// 封面照：從截圖裁出食物或店面，或從錄影擷取一格畫面。只在手機上處理。
(function (root) {
  const MAX = 900;

  async function bitmapFromImage(blob) {
    return createImageBitmap(blob);
  }

  // 從錄影擷取第 t 秒的畫面
  function frameFromVideo(blob, t) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      const done = (fn, x) => { URL.revokeObjectURL(url); fn(x); };
      v.onerror = () => done(reject, new Error('讀不了錄影'));
      v.onloadedmetadata = () => { v.currentTime = Math.min(Math.max(0, t || 1), Math.max(0, (v.duration || 1) - 0.1)); };
      v.onseeked = async () => {
        try {
          const c = document.createElement('canvas');
          c.width = v.videoWidth; c.height = v.videoHeight;
          c.getContext('2d').drawImage(v, 0, 0);
          done(resolve, await createImageBitmap(c));
        } catch (e) { done(reject, e); }
      };
      setTimeout(() => done(reject, new Error('擷取畫面逾時')), 15000);
    });
  }

  // box = [ymin, xmin, ymax, xmax]（0 到 1000）；沒有就取上半部（短影音截圖通常影片在上面）
  async function crop(bmp, box) {
    let [y0, x0, y1, x1] = Array.isArray(box) && box.length === 4 ? box.map((n) => Math.max(0, Math.min(1000, n)) / 1000) : [0.08, 0, 0.55, 1];
    if (y1 - y0 < 0.08 || x1 - x0 < 0.08) [y0, x0, y1, x1] = [0.08, 0, 0.55, 1];
    const sx = x0 * bmp.width, sy = y0 * bmp.height, sw = (x1 - x0) * bmp.width, sh = (y1 - y0) * bmp.height;
    const scale = Math.min(1, MAX / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
    c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
  }

  async function coverFrom(file, box, time) {
    if (!file || !file.blob) return null;
    const type = file.type || file.blob.type || '';
    try {
      const bmp = type.startsWith('video/') ? await frameFromVideo(file.blob, time) : await bitmapFromImage(file.blob);
      return await crop(bmp, box);
    } catch (_) { return null; }
  }

  root.FoodPhotos = { coverFrom };
})(window);
