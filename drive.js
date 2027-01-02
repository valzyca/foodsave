// Google 雲端硬碟備份：用 Google 登入（Google Identity Services 權杖），
// 權限只要 drive.file（只能看到這個 App 自己建立的檔案）。
(function (root) {
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const FOLDER = '吃喝玩樂地圖備份';
  let token = null, tokenExp = 0, gisLoading = null, client = null, clientId = null;

  function loadGis() {
    if (root.google && root.google.accounts && root.google.accounts.oauth2) return Promise.resolve();
    if (!gisLoading) gisLoading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true; s.onload = res; s.onerror = () => { gisLoading = null; rej(new Error('連不到 Google 登入，請確認網路。')); };
      document.head.append(s);
    });
    return gisLoading;
  }

  // 要在使用者按按鈕的當下呼叫，否則 Android 會擋掉登入視窗
  async function getToken(id) {
    if (!id) throw new Error('還沒輸入 Google 登入用的用戶端 ID，請到「設定」貼上。');
    if (token && Date.now() < tokenExp - 60000 && clientId === id) return token;
    await loadGis();
    return new Promise((res, rej) => {
      if (!client || clientId !== id) {
        clientId = id;
        client = root.google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPE, callback: () => {} });
      }
      client.callback = (r) => {
        if (r.error) { rej(new Error(r.error === 'access_denied' ? '你沒有允許存取雲端硬碟。' : 'Google 登入失敗：' + (r.error_description || r.error))); return; }
        token = r.access_token; tokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
        res(token);
      };
      client.error_callback = (e) => rej(new Error(e && e.type === 'popup_closed' ? '登入視窗被關掉了。' : 'Google 登入沒有完成，請再按一次。'));
      client.requestAccessToken({ prompt: '' });
    });
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {}) }));
    if (res.status === 401) { token = null; throw new Error('Google 登入過期了，請再按一次。'); }
    if (!res.ok) {
      let msg = res.status + '';
      try { const j = await res.json(); msg = (j.error && j.error.message) || msg; } catch (_) { /* ignore */ }
      if (/has not been used|is disabled/i.test(msg)) msg = '這個 Google Cloud 專案還沒啟用 Google Drive API，請照設定裡的步驟 2 啟用。';
      throw new Error('雲端硬碟：' + msg);
    }
    return res;
  }

  async function folderId(saved) {
    if (saved) {
      try {
        const r = await (await api(`https://www.googleapis.com/drive/v3/files/${saved}?fields=id,trashed`)).json();
        if (!r.trashed) return saved;
      } catch (_) { /* 找不到就重建 */ }
    }
    const q = encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const found = await (await api(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&spaces=drive`)).json();
    if (found.files && found.files.length) return found.files[0].id;
    const made = await (await api('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }),
    })).json();
    return made.id;
  }

  async function upload(blob, name, { clientId: id, folder }) {
    await getToken(id);
    const fid = await folderId(folder);
    const init = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,createdTime', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/json', 'X-Upload-Content-Length': String(blob.size) },
      body: JSON.stringify({ name, parents: [fid], mimeType: 'application/json' }),
    });
    const loc = init.headers.get('Location');
    if (!loc) {
      // 萬一瀏覽器讀不到上傳位置，改用一次送完的方式
      const boundary = 'foodsave' + Date.now();
      const body = new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`, JSON.stringify({ name, parents: [fid], mimeType: 'application/json' }),
        `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n`, blob, `\r\n--${boundary}--`]);
      const done = await (await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime', {
        method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body })).json();
      return { folder: fid, file: done };
    }
    const done = await (await api(loc, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: blob })).json();
    return { folder: fid, file: done };
  }

  async function list({ clientId: id, folder }) {
    await getToken(id);
    const fid = await folderId(folder);
    const q = encodeURIComponent(`'${fid}' in parents and trashed=false`);
    const r = await (await api(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=20&fields=files(id,name,size,createdTime)`)).json();
    return { folder: fid, files: r.files || [] };
  }

  async function download(fileId, { clientId: id }) {
    await getToken(id);
    return (await api(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`)).blob();
  }

  root.FoodDrive = { loadGis, getToken, upload, list, download, FOLDER };
})(window);
