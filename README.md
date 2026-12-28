# 吃喝玩樂地圖

在 IG、TikTok、YouTube Shorts 等 App 看到好吃好玩的影片時按「分享」傳進來。App 會把截圖、螢幕錄影或 YouTube 影片交給 Gemini，找出影片裡的店家和景點和分類標籤，你確認後自動歸類。

網址：https://valzyca.github.io/foodsave/

## 第一次使用

1. 用 Android **Chrome** 開 https://valzyca.github.io/foodsave/ ，按 ⋮ →「安裝應用程式」。
2. 申請 Gemini 金鑰：開 https://aistudio.google.com/apikey → 用 Google 帳號登入 → Create API key → 複製。
3. 打開 App →「設定」→ 貼上金鑰 → 「儲存並測試」。

## 怎麼存店

- **YouTube Shorts**：分享 → 吃喝玩樂地圖，AI 直接看影片。
- **IG、Threads、TikTok**：分享網址後，回到影片按「更多」展開貼文說明，截一張圖（或錄一段螢幕）再分享給吃喝玩樂地圖。3 分鐘內會自動合成同一筆。
- 收件匣出現確認卡：勾要存的店、改標籤 → 「存入勾選的店」。
- 免費方案的截圖和錄影會被 Google 拿去改善產品，請避開私人內容。

## 版本更新

程式由 Claude 直接推到 GitHub，GitHub Pages 會自動發布。手機上把 App 關掉重開一兩次，右上角版本號變了就是新版。變更紀錄見 [CHANGELOG.md](CHANGELOG.md)。

## 檔案說明

| 檔案 | 用途 |
|---|---|
| index.html、style.css、app.js | 畫面：收件匣、地點、標籤、設定 |
| ai.js | 呼叫 Gemini 分析截圖、錄影、YouTube，找菜單 |
| maps.js | Google 評分、定位、App 內地圖 |
| manifest.webmanifest | 安裝設定，包含分享選單（share_target） |
| sw.js | 接收分享、合併 3 分鐘內的分享、離線快取 |
| db.js | 手機上的資料庫 |
| takeout.js | 讀 Takeout zip／csv |
| icons/ | App 圖示 |
| CHANGELOG.md | 變更紀錄 |
