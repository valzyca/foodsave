// 讀 Google Takeout 匯出檔（zip 或 csv），只看欄位，不改、不上傳任何資料。
(function (root) {
  // ---- 讀 zip（用瀏覽器內建的解壓縮，不用外部套件） ----
  async function readZip(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(buf.buffer);
    // 找 End of Central Directory
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('這不是 zip 檔，或檔案不完整');
    const count = view.getUint16(eocd + 10, true);
    let p = view.getUint32(eocd + 16, true);
    const entries = [];
    for (let n = 0; n < count; n++) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      const flags = view.getUint16(p + 8, true);
      const method = view.getUint16(p + 10, true);
      const compSize = view.getUint32(p + 20, true);
      const nameLen = view.getUint16(p + 28, true);
      const extraLen = view.getUint16(p + 30, true);
      const commentLen = view.getUint16(p + 32, true);
      const localOff = view.getUint32(p + 42, true);
      const nameBytes = buf.subarray(p + 46, p + 46 + nameLen);
      const name = (flags & 0x800) ? new TextDecoder().decode(nameBytes) : new TextDecoder().decode(nameBytes);
      entries.push({ name, method, compSize, localOff });
      p += 46 + nameLen + extraLen + commentLen;
    }
    const out = [];
    for (const e of entries) {
      if (e.name.endsWith('/')) continue;
      const lnameLen = view.getUint16(e.localOff + 26, true);
      const lextraLen = view.getUint16(e.localOff + 28, true);
      const start = e.localOff + 30 + lnameLen + lextraLen;
      const data = buf.subarray(start, start + e.compSize);
      out.push({
        name: e.name,
        async text() {
          let bytes = data;
          if (e.method === 8) {
            const ds = new DecompressionStream('deflate-raw');
            bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
          } else if (e.method !== 0) {
            throw new Error('不支援的壓縮方式 ' + e.method);
          }
          return new TextDecoder('utf-8').decode(bytes);
        },
      });
    }
    return out;
  }

  // ---- 讀 CSV（支援引號、欄位內換行） ----
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
        } else field += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => !(r.length === 1 && r[0] === ''));
  }

  function summarizeCSV(name, text) {
    const rows = parseCSV(text);
    const header = rows[0] || [];
    const body = rows.slice(1);
    const filled = header.map((_, i) => body.filter((r) => (r[i] || '').trim() !== '').length);
    return {
      name,
      header,
      rowCount: body.length,
      filled,
      sample: body.slice(0, 3),
    };
  }

  async function inspect(fileList) {
    const results = [];
    const others = [];
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip') {
        const entries = await readZip(f);
        for (const e of entries) {
          if (/\.csv$/i.test(e.name)) results.push(summarizeCSV(e.name, await e.text()));
          else others.push(e.name);
        }
      } else if (/\.csv$/i.test(f.name) || f.type === 'text/csv') {
        results.push(summarizeCSV(f.name, await f.text()));
      } else {
        others.push(f.name);
      }
    }
    return { csvs: results, others };
  }

  // 讀出每個清單（CSV 檔名＝清單名）裡的地點：標題、備註、網址、留言
  function placesFromCSV(text) {
    const rows = parseCSV(text);
    const head = (rows[0] || []).map((x) => x.trim().toLowerCase());
    const col = (...names) => head.findIndex((x) => names.includes(x));
    const ti = col('標題', 'title', '名稱', 'name'), ni = col('備註', 'note', 'notes'), ui = col('網址', 'url'), ci = col('留言', 'comment', 'comments');
    const out = [];
    for (const r of rows.slice(1)) {
      const url = ui >= 0 ? (r[ui] || '').trim() : '';
      let title = ti >= 0 ? (r[ti] || '').trim() : '';
      if (!title && url) {
        // 有些列沒有標題，從網址 /maps/place/店名/ 取
        const m = url.match(/\/maps\/place\/([^/@?]+)/);
        if (m) { try { title = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (_) { title = m[1]; } }
      }
      if (!title) continue;
      out.push({ title, note: ni >= 0 ? (r[ni] || '').trim() : '', url, comment: ci >= 0 ? (r[ci] || '').trim() : '' });
    }
    return out;
  }

  async function readLists(fileList) {
    const lists = [];
    const add = (name, text) => {
      const list = name.split('/').pop().replace(/\.csv$/i, '');
      if (list) lists.push({ list, places: placesFromCSV(text) });
    };
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip') {
        for (const e of await readZip(f)) if (/\.csv$/i.test(e.name)) add(e.name, await e.text());
      } else if (/\.csv$/i.test(f.name) || f.type === 'text/csv') add(f.name, await f.text());
    }
    return lists;
  }

  root.Takeout = { inspect, parseCSV, readZip, readLists, placesFromCSV };
})(window);
