# Mikado City / World Trigger — Unity 6 URP 專案指南

本目錄（`unity/`）是將《境界觸發者》三門市與 BORDER 總部全 14 層完整遷移至 **Unity 6（URP 17）** 的開發專案，並已內建 **「本地測試精修 → GitHub 備份 → 一鍵同步網頁版（GitHub Pages + itch.io）」** 的完整工作流。

---

## 一、快速開始（在本機 Unity 6 打開即玩）

1. **拉取完整專案與 3D 模型資料到本機**：
   ```bash
   git pull origin main
   ```
   所有 3D 資產都已匯出在 `unity/Assets/` 中：
   - `Assets/Models/City/MikadoTerrain.glb`（三門市盆地地形、河川、橋樑、街區）
   - `Assets/Models/City/BorderHQ_Exterior.glb`（V1.0.9 動漫打磨 BORDER 總部外觀＋真實 350 m 屋頂＋主門＆頂樓電梯間）
   - `Assets/Models/HQ/Floor_1F.glb` ～ `Floor_B3.glb`（全 14 層獨立樓層白模，含 B2 遠征艇與 B3 母觸發器）
   - `Assets/Models/Avatar/adult-explorer.glb`（3D 動漫角色與 14 組動作）
   - `Assets/Textures/BORDER/*.png`（原版六角 BORDER 徽章、預鑄混凝土、中庭立面、屋頂停機坪）
   - `Assets/Resources/Data/hq_manifest.json`（全 14 層出生點、電梯、門、座位、傳送門座標）

2. **用 Unity Hub 開啟專案**：
   - 在 Unity Hub 點擊 **Add → Add project from disk**，選擇本倉庫內的 **`world-trigger/unity`** 資料夾。
   - 使用你電腦上已安裝的 **Unity 6（6000.x）** 開啟（首次開啟 Unity 會自動下載 URP 與官方 `glTFast` 套件，約 1–3 分鐘）。

3. **一鍵自動組裝所有場景與動漫光影**：
   - 進入編輯器後，若跳出歡迎視窗直接點「立即組裝」，或手動點上方選單：
     **`BORDER → 1. 一鍵自動組裝全場景與 URP 動漫渲染 (Build All Scenes)`**
   - 腳本會自動建立並綁定：
     - URP 17 渲染資產＋**動漫深度法線描邊（`BorderAnimeOutlineFeature`）**＋ACES 色調映射＆選擇性 Bloom
     - 主場景 **`Assets/Scenes/MikadoCity.unity`**（三門市、BORDER 外觀、350 m 屋頂、角色、軍事戰術 HUD、AI 戰鬥系統）
     - 全 14 層獨立樓層場景 **`Assets/Scenes/HQ/HQ_1F.unity` ～ `HQ_B3.unity`** 並自動加入 Build Settings！

4. **按下 Play 直接在本地測試！**
   - `WASD` 移動、`Shift` 衝刺、`Space` 跳躍、`C` 蹲下、`V` 切換第一／第三人稱
   - `Q` 按住準備／放開釋放蚱蜢、`E` 生成立方體、右鍵分割 `1→8→27`、左鍵發射／揮刀、`G` 刀劍蓄力重擊、`X` 防禦招架、`Alt` 閃避、`1–4 / 5–8` 切換主副槽、`Z` 切換射擊側、`T` 切換鎖定目標
   - `F` 進出 BORDER 主門／外部 350 m 頂樓主電梯間／電梯面板／座椅／設備，`Esc` / `F2` 開啟軍事戰術個人終端

---

## 二、如何升級美術擬真度（告別積木感）

1. **一鍵套用動漫 Cel 著色器**：
   - 選取場景中任一建築或物件，點擊 **`BORDER → 3. 將選取物件材質升級為動漫 Cel 著色器`**，即可將標準材質轉為三階動漫光影＋邊緣光（`BORDER/AnimeCelLit`），並自動搭配全螢幕細線描邊！
2. **替換精細模型（Blender / Unity Asset Store）**：
   - 每一層樓都是獨立場景（`HQ_1F.unity` ～ `HQ_B3.unity`），外圍城市與基地主體在 `MikadoCity.unity`。
   - 你只需要把精細的 `.glb` / `.fbx` 模型拖入場景對齊原本的白模位置，把白模隱藏或刪除即可；**所有傳送門、電梯、座位、門與戰鬥腳本完全不受影響**！
3. **烘焙電影級光影（Lightmap）**：
   - 打開任一室內場景（例如 `HQ_57F.unity` 或 `HQ_1F.unity`），開啟 **Window → Rendering → Lighting → Generate Lighting**，即可烘焙柔和的間接光與牆角陰影（AO），網頁版也能零負擔跑出劇場版光影！

---

## 三、本地備份到 GitHub ＋ 自動同步網頁版（GitHub Pages & itch.io）

### 步驟 A：在 Unity 6 建置網頁包（僅需在要更新網頁版時執行）
1. 確認 Unity Hub 的 Unity 6 已勾選安裝 **Web Build Support** 模組。
2. 在 Unity 6 上方選單點擊：
   **`BORDER → 2. 一鍵建置網頁版並同步至 GitHub Pages + itch.io ZIP (Build WebGL)`**
   - 自動啟用 **Gzip + Decompression Fallback**（讓 GitHub Pages 也能無痛直接跑 Unity WebGL！）。
   - 輸出至 `unity/WebGLBuild/`，並同時打包好 `unity/WebGLBuild_itch.zip`（可直接手動拖上傳到 itch.io）。

### 步驟 B：一鍵備份專案並同步發布到網頁
- **Windows**：直接雙擊執行倉庫內的 **`scripts/sync-unity-backup.bat`**
- **macOS / Linux**：執行 **`./scripts/sync-unity-backup.sh "本次更新說明"`**

推送至 GitHub `main` 後會自動完成三件事：
1. **完整備份**：你的所有 Unity 場景、C# 腳本、Shader、精修模型與貼圖全部安全備份至 GitHub（`Library/` 等暫存檔已由 `.gitignore` 自動排除）。
2. **自動更新 GitHub Pages 網頁版**：`.github/workflows/pages.yml` 會偵測到 `unity/WebGLBuild/index.html` 並自動部署至：
   `https://youhong2006.github.io/world-trigger/unity/`
3. **自動推送至 itch.io（`youhong2006/world-trigger`）**：
   - 只要到 itch.io **Account Settings → Developer → API keys** 產生一把 API Key，貼到 GitHub 倉庫 **Settings → Secrets and variables → Actions** 新增 Secret 名稱 **`BUTLER_API_KEY`**；
   - 之後每次推送 `unity/WebGLBuild/`，`.github/workflows/deploy-itch.yml` 就會自動透過 `butler` 推送到 `https://youhong2006.itch.io/world-trigger` 的 HTML5 網頁試玩通道！
   - （若暫時不想設 Secret，也可以直接把 Unity 自動生成的 `unity/WebGLBuild_itch.zip` 拖進 itch.io 遊戲後台上傳，並勾選 **This file will be played in the browser** 即可！）
