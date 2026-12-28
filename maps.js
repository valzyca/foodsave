// Google 地圖：地點搜尋（評分、精確位置）和 App 內地圖。
// Google 規定：place ID 可以長期存；經緯度最多存 30 天；評分不能存，所以只放在記憶體裡，關掉 App 就要重查。
(function (root) {
  const PLACES = 'https://places.googleapis.com/v1';
  const LOCATION_TTL = 30 * 24 * 3600 * 1000;
  const ratingCache = new Map(); // placeId → { rating, count, at }

  async function placesError(res) {
    let msg = String(res.status);
    try { const j = await res.json(); msg = (j.error && j.error.message) || msg; } catch (_) { /* ignore */ }
    if (res.status === 400 && /API key/i.test(msg)) return new Error('Google 地圖金鑰不對，請到設定頁重新貼上。');
    if (res.status === 403) return new Error('Google 地圖金鑰沒有開這個功能或沒有權限：' + msg);
    if (res.status === 429) return new Error('今天的 Google 地圖查詢次數用完了，明天再試。');
    return new Error('Google 地圖回應錯誤 ' + res.status + '：' + msg);
  }

  function shape(pl) {
    return {
      placeId: pl.id,
      name: (pl.displayName && pl.displayName.text) || '',
      address: pl.formattedAddress || '',
      location: pl.location ? { lat: pl.location.latitude, lng: pl.location.longitude } : null,
      rating: pl.rating == null ? null : pl.rating,
      count: pl.userRatingCount || 0,
      mapsUri: pl.googleMapsUri || '',
    };
  }

  // 用「店名＋分店＋地址」搜尋，回傳最多 3 個候選
  async function search(place, key) {
    if (!key) throw new Error('還沒輸入 Google 地圖金鑰，請到「設定」貼上。');
    const region = (place.tags && place.tags.region || []).slice(1).join('');
    const q = [place.name, place.branch, place.address || region].filter(Boolean).join(' ');
    const res = await fetch(PLACES + '/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri',
      },
      body: JSON.stringify({ textQuery: q, languageCode: 'zh-TW', regionCode: 'TW', maxResultCount: 3 }),
    });
    if (!res.ok) throw await placesError(res);
    const data = await res.json();
    const list = (data.places || []).map(shape);
    for (const c of list) if (c.rating != null) ratingCache.set(c.placeId, { rating: c.rating, count: c.count, at: Date.now() });
    return list;
  }

  // 已經有 place ID：查評分和最新位置
  async function details(placeId, key) {
    if (!key) throw new Error('還沒輸入 Google 地圖金鑰，請到「設定」貼上。');
    const res = await fetch(PLACES + '/places/' + encodeURIComponent(placeId) + '?languageCode=zh-TW', {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,rating,userRatingCount,googleMapsUri' },
    });
    if (!res.ok) throw await placesError(res);
    const c = shape(await res.json());
    if (c.rating != null) ratingCache.set(c.placeId, { rating: c.rating, count: c.count, at: Date.now() });
    return c;
  }

  // 把搜尋結果記到地點上（只存 place ID、Google 地圖連結和 30 天內的位置）
  function attach(place, c) {
    place.google = {
      placeId: c.placeId,
      mapsUri: c.mapsUri,
      name: c.name,
      location: c.location,
      locationAt: c.location ? new Date().toISOString() : null,
    };
    if (!place.address && c.address) place.address = c.address;
  }

  function locationOf(place) {
    const g = place.google;
    if (!g || !g.location || !g.locationAt) return null;
    if (Date.now() - Date.parse(g.locationAt) > LOCATION_TTL) return null;
    return g.location;
  }

  function cachedRating(place) {
    return place.google ? ratingCache.get(place.google.placeId) || null : null;
  }

  // ---- App 內地圖 ----
  let loading = null;
  function loadMapsJs(key) {
    if (root.google && root.google.maps && root.google.maps.importLibrary) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      root.__foodsaveMapsReady = () => resolve();
      const s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key)
        + '&v=weekly&loading=async&language=zh-TW&region=TW&callback=__foodsaveMapsReady';
      s.async = true;
      s.onerror = () => { loading = null; reject(new Error('載入 Google 地圖失敗，請檢查網路或金鑰。')); };
      document.head.append(s);
    });
    // 金鑰錯誤時 Google 會呼叫這個
    root.gm_authFailure = () => { const el = document.getElementById('map-status'); if (el) el.textContent = '✗ Google 地圖金鑰無法使用（可能不對、或沒開 Maps JavaScript API）。'; };
    return loading;
  }

  root.FoodMaps = { search, details, attach, locationOf, cachedRating, loadMapsJs };
})(window);
