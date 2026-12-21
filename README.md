# 美食一鍵存（v0.1 分享實測頁）

在 IG、TikTok、YouTube Shorts 等 App 看到美食影片時按「分享」傳進來。v0.1 只做實測：看各平台分享時實際帶了什麼（標題、文字、連結、圖片），作為之後自動找店名的依據。

網址：https://valzyca.github.io/foodsave/

## 部署到 GitHub Pages（第一次，用電腦做比較方便）

1. 解壓縮 `foodsave-v0.1.0.zip`，會得到一個 `foodsave` 資料夾。
2. 開 https://github.com/new
   - Repository name 填 `foodsave`
   - 選 **Public**（免費帳號的 GitHub Pages 只能用公開 repo；裡面只有程式，你的分享紀錄存在手機，不會上傳）
   - 其他選項都不用勾，按 **Create repository**。
3. 在新 repo 頁面點 **uploading an existing file** 這個連結。
4. 打開 `foodsave` 資料夾，把裡面的**所有檔案和 `icons` 資料夾**一起拖進網頁（是拖資料夾裡面的東西，不是拖 `foodsave` 資料夾本身）。
   - `.nojekyll` 是隱藏檔，Windows 要在檔案總管「檢視」勾「隱藏的項目」、Mac 按 `Cmd+Shift+.` 才看得到。漏了也能用，只是部署慢一點。
5. 最下面 Commit message 可以填 `v0.1.0`，按 **Commit changes**。
6. 到 repo 的 **Settings → Pages**：
   - Source 選 **Deploy from a branch**
   - Branch 選 **main**，資料夾選 **/ (root)**，按 **Save**。
7. 等 1 到 2 分鐘，重新整理 Settings → Pages，上面會出現 `Your site is live at https://valzyca.github.io/foodsave/`。

## 安裝到 Android 手機

1. 用手機 **Chrome** 開 https://valzyca.github.io/foodsave/
2. 按頁面上的「安裝到主畫面」，或 Chrome 右上角 ⋮ →「安裝應用程式」（有些版本叫「加到主畫面」→ 選「安裝」）。
3. 主畫面出現紅色圖釘圖示就裝好了。

## 實測清單

每項做完都回到 App 看一下，最後按「分享全部給 Claude」，選 Claude 再選這個專案送出（或按「複製全部報告」貼上）。

- [ ] IG Reels：影片按分享（紙飛機）→ 找「美食一鍵存」（可能要按「更多」或「分享到…」）
- [ ] IG 一般貼文（照片）
- [ ] TikTok：分享 →「更多」→ 美食一鍵存
- [ ] YouTube Shorts：分享 → 美食一鍵存
- [ ] Facebook Reels（有用的話）
- [ ] 小紅書、Threads、抖音（有用的話）
- [ ] 截圖：在相簿選一張美食影片截圖 → 分享 → 美食一鍵存
- [ ] Google 地圖：分享一家店 → 美食一鍵存（之後匯入、比對會用到）
- [ ] 開飛航模式再開 App，確認能打開
- [ ] Takeout：在 App 最下面選你的 Takeout zip，按「複製欄位報告」貼回專案

截圖之後會交給 AI 讀，請避開聊天畫面、地址、電話等私人內容。

## 之後更新版本

1. 到 repo 首頁 → **Add file → Upload files**，把新版資料夾裡的檔案全部拖進去（同名檔會被覆蓋），Commit。
2. 等 1 到 2 分鐘，手機上把 App 關掉重開兩次，右上角版本號變了就是新版。

## 檔案說明

| 檔案 | 用途 |
|---|---|
| index.html、style.css、app.js | 畫面 |
| manifest.webmanifest | 安裝設定，包含分享選單（share_target） |
| sw.js | 接收分享、離線快取 |
| db.js | 手機上的資料庫 |
| takeout.js | 讀 Takeout zip／csv |
| icons/ | App 圖示 |
| CHANGELOG.md | 變更紀錄 |
