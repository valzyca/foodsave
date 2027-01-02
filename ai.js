// 交給 Gemini 讀截圖、螢幕錄影、YouTube 連結，找出影片裡的店家和分類標籤。
(function (root) {
  const API = 'https://generativelanguage.googleapis.com';
  const INLINE_LIMIT = 15 * 1024 * 1024; // 超過就先上傳到 Gemini 暫存（48 小時後 Google 自動刪除）

  const CATEGORIES = ['美食', '住宿', '景點', '親子', '玩樂體驗', '展覽', '購物', '玩具店', '露營', '步道', '溫泉', '汽車', '其他'];
  const PRICES = ['平價', '中等', '偏貴', '好吃也好貴', '不確定'];
  const MEALS = ['早餐', '午餐', '晚餐', '宵夜', '點心'];

  const SCHEMA = {
    type: 'OBJECT',
    properties: {
      summary: { type: 'STRING', description: '這支影片／貼文在介紹什麼，一句話，繁體中文' },
      creator: { type: 'STRING', description: '創作者帳號名稱，看不出來就留空' },
      needMore: { type: 'STRING', description: '資訊不夠找出店家時，說明還需要什麼（例如展開貼文說明再截圖）；夠的話留空' },
      places: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING', description: '店名，不含分店' },
            branch: { type: 'STRING', description: '分店名，沒有就留空' },
            address: { type: 'STRING', description: '完整地址；只有地標就寫地標' },
            country: { type: 'STRING', description: '國家，例如 台灣、日本' },
            city: { type: 'STRING', description: '縣市，例如 新北市、東京都' },
            district: { type: 'STRING', description: '行政區，例如 蘆洲區、澀谷區' },
            category: { type: 'STRING', enum: CATEGORIES, description: '吃的喝的（餐廳、小吃、甜點、咖啡、飲料、酒吧）一律是「美食」' },
            items: { type: 'ARRAY', items: { type: 'STRING' }, description: '餐飲寫品項（例如 油飯）；其他地點寫玩法或亮點（例如 沙坑、夜景）' },
            meals: { type: 'ARRAY', items: { type: 'STRING', enum: MEALS }, description: '適合的用餐時段，可多選；依營業時間和品項判斷' },
            scenes: { type: 'ARRAY', items: { type: 'STRING' }, description: '適合情境，例如 親子、聚餐、約會、一個人、宵夜；看不出來就空陣列' },
            price: { type: 'STRING', enum: PRICES },
            phone: { type: 'STRING' },
            eventTime: { type: 'STRING', description: '如果是餐車、市集、快閃等限時出現的地點，寫出現的日期和時段；固定店家留空' },
            evidence: { type: 'STRING', description: '在哪裡看到這家店的資訊，例如 貼文說明、影片字幕 0:35、招牌' },
            photoMedia: { type: 'INTEGER', description: '最適合當這個地點封面照的附件編號（看「附件 #編號」）；沒有合適的就 -1' },
            photoBox: { type: 'ARRAY', items: { type: 'INTEGER' }, description: '封面照在那張圖（或錄影畫面）裡的範圍 [ymin, xmin, ymax, xmax]，0 到 1000；只框食物、店面或景色本身，避開文字、按鈕、字幕、人臉' },
            photoTime: { type: 'NUMBER', description: '附件是錄影時，最好看的那一格畫面在第幾秒' },
            confidence: { type: 'NUMBER', description: '0 到 1，確定這是一家真實店家且資訊正確的程度' },
          },
          required: ['name', 'category', 'confidence'],
        },
      },
    },
    required: ['summary', 'places'],
  };

  const PROMPT = `你是幫使用者整理「吃喝玩樂」短影音的助理。請讀附上的截圖、螢幕錄影或影片，加上分享文字，
找出裡面介紹的「每一個」地點：餐廳、小吃、甜點、咖啡、飲料、酒吧，也包括景點、親子、玩樂體驗、展覽、住宿、購物、露營、步道、溫泉等（一支影片可能介紹好幾個，全部列出）。
規則：
- 店名、地址優先取自貼文說明、字幕、招牌；不要自己編造地址，不確定就留空並降低 confidence。
- 地區用繁體中文（台灣用「新北市」「蘆洲區」這種寫法）。
- 吃的喝的（餐廳、小吃、甜點、咖啡、飲料、酒吧）category 一律寫「美食」，是甜點、咖啡、飲料或酒吧的話寫進 items。
- items 寫影片裡實際介紹的品項；非餐飲地點寫介紹到的玩法、設施或亮點（例如 沙坑、夜景、溜滑梯）。
- meals 只用在吃喝的地點，依營業時間和品項判斷適合的時段（早餐、午餐、晚餐、宵夜、點心，可多選），例如 16:00-20:00 的餐車是晚餐，豆花、雞蛋糕是點心。
- scenes 和 price 盡量依內容推測（例如攤販、市場通常是平價），真的看不出來才留空。
- 如果是餐車、市集、快閃店，eventTime 寫出攤日期時段，address 寫出攤地點。
- 截圖若只看到影片畫面、看不到店名，places 回空陣列，needMore 說明要補什麼。
- photoMedia／photoBox／photoTime：幫每個地點挑一個最像商業攝影的畫面當封面（食物特寫、店面或景色），框的範圍不要包含 App 介面、文字、字幕和人臉；完全沒有合適畫面就 photoMedia=-1。
- 全部用繁體中文回答。`;

  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  // 截圖縮到長邊 1600px 再送，省流量也省額度，字還看得清楚
  async function shrinkImage(blob, maxSide = 1600) {
    try {
      const bmp = await createImageBitmap(blob);
      const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      if (scale === 1 && blob.size < 1.5 * 1024 * 1024) return blob;
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
    } catch (_) {
      return blob;
    }
  }

  function youtubeWatchUrl(u) {
    try {
      const url = new URL(u);
      const host = url.hostname.replace(/^www\.|^m\./, '');
      let id = '';
      if (host === 'youtu.be') id = url.pathname.slice(1);
      else if (host.endsWith('youtube.com')) {
        if (url.pathname.startsWith('/shorts/')) id = url.pathname.split('/')[2];
        else id = url.searchParams.get('v') || '';
      }
      return id ? 'https://www.youtube.com/watch?v=' + id : '';
    } catch (_) { return ''; }
  }

  async function apiError(res) {
    let msg = res.status + '';
    try {
      const j = await res.json();
      msg = (j.error && j.error.message) || msg;
    } catch (_) { /* ignore */ }
    if (res.status === 400 && /API key/i.test(msg)) return new Error('Gemini 金鑰不對，請到設定頁重新貼上。');
    if (res.status === 403) return new Error('Gemini 金鑰沒有權限：' + msg);
    if (res.status === 404) return new Error('找不到這個模型，請到設定頁換一個模型名稱。（' + msg + '）');
    if (res.status === 429) return new Error('今天的免費額度用完了，或太頻繁，請晚點再試。（' + msg + '）');
    return new Error('Gemini 回應錯誤 ' + res.status + '：' + msg);
  }

  async function uploadFile(key, blob, onStatus) {
    onStatus && onStatus('上傳錄影中…');
    const start = await fetch(API + '/upload/v1beta/files', {
      method: 'POST',
      headers: {
        'x-goog-api-key': key,
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(blob.size),
        'X-Goog-Upload-Header-Content-Type': blob.type || 'video/mp4',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ file: { display_name: 'foodsave-' + Date.now() } }),
    });
    if (!start.ok) throw await apiError(start);
    const uploadUrl = start.headers.get('x-goog-upload-url');
    if (!uploadUrl) throw new Error('上傳錄影失敗：拿不到上傳網址');
    const up = await fetch(uploadUrl, {
      method: 'POST',
      headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' },
      body: blob,
    });
    if (!up.ok) throw await apiError(up);
    let file = (await up.json()).file;
    // 等 Google 處理完影片
    for (let i = 0; i < 60 && file.state === 'PROCESSING'; i++) {
      onStatus && onStatus('Google 處理錄影中…');
      await new Promise((r) => setTimeout(r, 3000));
      const g = await fetch(API + '/v1beta/' + file.name, { headers: { 'x-goog-api-key': key } });
      if (!g.ok) throw await apiError(g);
      file = await g.json();
    }
    if (file.state !== 'ACTIVE') throw new Error('錄影處理失敗（' + file.state + '）');
    return { file_data: { file_uri: file.uri, mime_type: file.mimeType || blob.type } };
  }

  // share: 收件匣的一筆；回傳 { summary, creator, needMore, places[] }
  async function analyze(share, { key, model, onStatus, lists = [] }) {
    if (!key) throw new Error('還沒輸入 Gemini 金鑰，請到「設定」貼上。');
    const f = share.fields || {};
    const parts = [];
    const ctx = [];
    if (f.title) ctx.push('分享標題：' + f.title);
    if (f.text) ctx.push('分享文字：' + f.text);
    if (f.url) ctx.push('分享連結：' + f.url);
    if (share.keyword) {
      const k = share.keyword;
      ctx.push(`使用者用關鍵字「${k.text}」指定了這支影片介紹的地點` + (k.google ? `，在 Google 地圖對到：${k.google.name}（${k.google.address}）` : '') +
        '。請以這個地點為主填資料（地區、類別、品項等依店名和地址判斷，不確定就留空），不要編造其他地點；截圖或影片裡另外看得到的地點才另外列。');
    }
    let prompt = PROMPT;
    const schema = JSON.parse(JSON.stringify(SCHEMA));
    if (lists.length) {
      // 使用者自己在 Google 地圖建的清單：請 AI 從裡面挑適合的
      schema.properties.places.items.properties.lists = { type: 'ARRAY', items: { type: 'STRING', enum: lists }, description: '這個地點適合放進使用者的哪些清單，可多選；都不適合就空陣列' };
      prompt += '\n- lists 從使用者自己的清單裡挑適合的（可多選），清單有：' + lists.join('、') + '。依清單名稱的意思判斷，例如「台灣好吃」放台灣的美食、「日本想去的地點」放日本的地點。';
    }
    parts.push({ text: prompt + '\n\n' + (ctx.join('\n') || '（沒有分享文字）') });

    const mediaFiles = []; // 附件編號 → share.files 的位置
    for (const [fi, file] of (share.files || []).entries()) {
      if (!file.blob) continue;
      const type = file.type || file.blob.type || '';
      if (/^(image|video)\//.test(type)) {
        parts.push({ text: `附件 #${mediaFiles.length}（${type.startsWith('video/') ? '螢幕錄影' : '截圖'}）` });
        mediaFiles.push(fi);
      }
      if (type.startsWith('image/')) {
        onStatus && onStatus('準備截圖…');
        const small = await shrinkImage(file.blob);
        parts.push({ inline_data: { mime_type: small.type || 'image/jpeg', data: await toBase64(small) } });
      } else if (type.startsWith('video/')) {
        if (file.blob.size <= INLINE_LIMIT) {
          onStatus && onStatus('準備錄影…');
          parts.push({ inline_data: { mime_type: type, data: await toBase64(file.blob) } });
        } else {
          parts.push(await uploadFile(key, file.blob, onStatus));
        }
      }
    }

    const urls = root.FoodUtil.allUrls(share);
    for (const u of urls) {
      const yt = youtubeWatchUrl(u);
      if (yt) { parts.push({ file_data: { file_uri: yt } }); break; }
    }

    onStatus && onStatus('AI 分析中…');
    const res = await fetch(API + '/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.2 },
      }),
    });
    if (!res.ok) throw await apiError(res);
    const data = await res.json();
    const cand = data.candidates && data.candidates[0];
    const text = cand && cand.content && cand.content.parts ? cand.content.parts.map((p) => p.text || '').join('') : '';
    if (!text) {
      const why = (data.promptFeedback && data.promptFeedback.blockReason) || (cand && cand.finishReason) || '沒有內容';
      throw new Error('AI 沒有回答（' + why + '）');
    }
    let out;
    try { out = JSON.parse(text); } catch (_) { throw new Error('AI 回答格式不對，請按「重新分析」。'); }
    out.places = Array.isArray(out.places) ? out.places : [];
    out.mediaFiles = mediaFiles;
    out.usage = data.usageMetadata || null;
    out.model = model;
    return out;
  }

  // ---- 菜單 ----
  const MENU_SCHEMA = {
    type: 'OBJECT',
    properties: {
      found: { type: 'BOOLEAN' },
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING' },
            price: { type: 'STRING', description: '價格，原樣照抄，例如 NT$45、小 35／大 50；看不到就留空' },
            section: { type: 'STRING', description: '菜單上的分類，例如 飯類、湯品；沒有就留空' },
          },
          required: ['name'],
        },
      },
      updated: { type: 'STRING', description: '菜單上或來源頁看得到的日期；看不到就留空' },
      note: { type: 'STRING', description: '補充說明，例如 只看到部分品項、價格可能已調整' },
    },
    required: ['found', 'items'],
  };

  function placeLabel(p) {
    const region = (p.tags && p.tags.region || []).slice(1).join('');
    return [p.name, p.branch, region, p.address].filter(Boolean).join(' ');
  }

  function parseJsonText(text) {
    const m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) throw new Error('AI 回答格式不對');
    return JSON.parse(m[0]);
  }

  async function callModel(key, model, body) {
    const res = await fetch(API + '/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await apiError(res);
    const data = await res.json();
    const cand = data.candidates && data.candidates[0];
    const text = cand && cand.content && cand.content.parts ? cand.content.parts.map((p) => p.text || '').join('') : '';
    if (!text) throw new Error('AI 沒有回答（' + ((cand && cand.finishReason) || '沒有內容') + '）');
    return { text, cand, data };
  }

  // 上網找店家公開的菜單（需要能用 Google 搜尋的模型，例如 gemini-2.5-flash）
  async function findMenu(place, { key, model }) {
    if (!key) throw new Error('還沒輸入 Gemini 金鑰，請到「設定」貼上。');
    const prompt = `請用 Google 搜尋找這家店公開的菜單：${placeLabel(place)}
優先找店家官網、店家自己的 Facebook／Instagram 貼文、外送或點餐平台（foodpanda、Uber Eats、iCHEF 等）。
只列出你在搜尋結果裡實際看到的品項和價格，不要猜，也不要用同名但不同地區的店。
找不到就回 found=false、items 空陣列，並在 note 說明。
只回 JSON，不要其他文字，格式：
{"found":true,"items":[{"name":"","price":"","section":""}],"updated":"","note":""}
全部用繁體中文。`;
    const { text, cand } = await callModel(key, model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.1 },
    });
    const out = parseJsonText(text);
    const gm = cand.groundingMetadata || {};
    out.sources = (gm.groundingChunks || []).map((c) => c.web).filter(Boolean).map((w) => ({ url: w.uri, title: w.title || '' }));
    out.queries = gm.webSearchQueries || [];
    out.items = Array.isArray(out.items) ? out.items : [];
    return out;
  }

  // 讀菜單截圖（例如 Google 地圖上的菜單照片）
  async function readMenuImages(blobs, place, { key, model }) {
    if (!key) throw new Error('還沒輸入 Gemini 金鑰，請到「設定」貼上。');
    const parts = [{ text: `這是「${placeLabel(place)}」的菜單截圖（可能是 Google 地圖上的菜單照片或店家貼文）。
請把看得到的品項、價格、分類照原樣抄成文字，不要猜看不清楚的字；不是菜單就回 found=false。全部用繁體中文。` }];
    for (const b of blobs) {
      const small = await shrinkImage(b, 2000);
      parts.push({ inline_data: { mime_type: small.type || 'image/jpeg', data: await toBase64(small) } });
    }
    const { text } = await callModel(key, model, {
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: MENU_SCHEMA, temperature: 0.1 },
    });
    const out = JSON.parse(text);
    out.items = Array.isArray(out.items) ? out.items : [];
    return out;
  }

  // 從 Google 地圖清單匯入的店：只有店名（可能有地址、備註），請 AI 補標籤
  async function tagPlaces(items, { key, model }) {
    if (!key) throw new Error('還沒輸入 Gemini 金鑰，請到「設定」貼上。');
    const props = SCHEMA.properties.places.items.properties;
    const schema = { type: 'OBJECT', properties: { places: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      i: { type: 'INTEGER', description: '對應輸入的編號' },
      country: props.country, city: props.city, district: props.district, category: props.category,
      items: props.items, meals: props.meals, scenes: props.scenes, price: props.price,
      sure: { type: 'BOOLEAN', description: '知道這是哪個地點才填 true；不認得就 false，其他欄位留空' },
    }, required: ['i', 'sure'] } } }, required: ['places'] };
    const lines = items.map((x, i) => `#${i} ${x.name}${x.address ? '｜地址：' + x.address : ''}${x.list ? '｜清單：' + x.list : ''}${x.note ? '｜備註：' + x.note : ''}`);
    const text = `下面是使用者存在 Google 地圖清單裡的地點。請依你知道的資訊替每個地點補上地區、類別、品項（餐飲寫招牌品項，其他地點寫玩法或亮點）、適合時段、情境、價位。
吃的喝的（餐廳、小吃、甜點、咖啡、飲料、酒吧）一律是「美食」。不認得或不確定的地點 sure=false、其他留空，不要猜。清單名稱可以當地區或類別的線索（例如「日本想去的地點」多半在日本）。全部用繁體中文。
${lines.join('\n')}`;
    const { text: out } = await callModel(key, model, {
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.1 },
    });
    return JSON.parse(out).places || [];
  }

  // 舊地點重挑封面：給截圖和店名，請 AI 標出每家最適合當封面的位置
  async function pickCovers(blobs, names, { key, model }) {
    if (!key) throw new Error('還沒輸入 Gemini 金鑰，請到「設定」貼上。');
    const parts = [{ text: `下面是 ${blobs.length} 張短影音截圖，編號從 0 開始。請替每個地點（${names.join('、')}）挑一張最適合當封面的圖，並標出裁切範圍。
封面要像商業攝影：只框食物、店面、景色或活動本身；避開字幕、貼文文字、App 按鈕（例如「觀看更多 Reel」）、人臉特寫和介面。
box 是 [ymin, xmin, ymax, xmax]，0 到 1000。找不到乾淨又跟這個地點有關的畫面，media 回 -1。` }];
    for (const [i, b] of blobs.entries()) {
      parts.push({ text: `圖 #${i}` });
      const small = await shrinkImage(b, 1600);
      parts.push({ inline_data: { mime_type: small.type || 'image/jpeg', data: await toBase64(small) } });
    }
    const schema = { type: 'OBJECT', properties: { covers: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      name: { type: 'STRING' }, media: { type: 'INTEGER' }, box: { type: 'ARRAY', items: { type: 'INTEGER' } } }, required: ['name', 'media'] } } }, required: ['covers'] };
    const { text } = await callModel(key, model, {
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.1 },
    });
    return (JSON.parse(text).covers || []);
  }

  async function testKey(key) {
    const res = await fetch(API + '/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key } });
    if (!res.ok) throw await apiError(res);
    return true;
  }

  root.FoodAI = { analyze, pickCovers, tagPlaces, testKey, findMenu, readMenuImages, youtubeWatchUrl, CATEGORIES, PRICES, MEALS };
})(window);
