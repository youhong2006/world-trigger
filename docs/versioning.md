# 版本備份與修正紀錄

## 版本規則

依使用者指示，以 **V1.0.0** 保存目前遊戲；每完成並交付一次修正，增加最後一段：**V1.0.1 → V1.0.2 → V1.0.3**。這項規則也記錄於根目錄 `AGENTS.md`，供後續開發沿用。

版本標籤使用大寫 `V`；npm 套件版本不含 `V`。已發布的標籤不移動，保留每一版程式、素材及文件快照。GitHub Pages 顯示最新部署，舊版程式由標籤取得。

| 版本 | 日期（台灣） | 遊戲提交 | 內容 |
| --- | --- | --- | --- |
| [V1.0.13](https://github.com/youhong2006/world-trigger/tree/V1.0.13) | 2026-12-13 | 以 `V1.0.13` 標籤為準 | 修正六角盾與弧月刀氣網格法線相消引起的黑斑與大面積白光，補上光帶的光照資料、限制 Bloom 高亮值並啟用相機異常像素過濾。透過 Unity MCP 在 7F 驗證第一、第三人稱 HDR 畫面。 |
| [V1.0.12](https://github.com/youhong2006/world-trigger/tree/V1.0.12) | 2026-12-13 | 以 `V1.0.12` 標籤為準 | Unity 6 加入 64 分割、展開擴散度、15 m/s 低速彈幕與雙側射擊。Q 點按連跳、長按放置、近牆蹬踏。單盾反擊、全周盾、H 旋空 22 m、命中停頓與刀鞘。獵犬八種彈道及三段追蹤圖、雙列觸發槽，三門市與 7F 的訓練柱及掩體可切割或擊碎。Unity 6000.3.11f1 無畫面 Play Mode 測試確認雙側 128 發、單盾反擊、全周防禦、牆面偵測、空間切割與載入 7F。網頁版 172 項測試通過。 |
| [V1.0.11](https://github.com/youhong2006/world-trigger/tree/V1.0.11) | 2026-12-11 | 以 `V1.0.11` 標籤為準 | 新增 itch.io 專用相對路徑網頁建置指令 `npm run build:itch`（`vite build --base=./ --outDir dist-itch`，修正 iframe 子目錄資源路徑），並升級 `.github/workflows/deploy-itch.yml` 支援在尚未建置 Unity 6 WebGL 前即自動將目前可遊玩的網頁版推送至 `youhong2006/world-trigger:html5`（待日後推送 `unity/WebGLBuild/` 後自動無縫切換為 Unity 6 WebGL 版本）；同步於 GitHub Release `V1.0.11` 附上可直接拖曳上傳 itch.io 遊玩的 `world-trigger-V1.0.11-itch-html5.zip`。 |
| [V1.0.10](https://github.com/youhong2006/world-trigger/tree/V1.0.10) | 2026-12-11 | 以 `V1.0.10` 標籤為準 | 新增完整 **Unity 6（URP 17）動漫渲染版專案（`unity/`）與本機測試 → GitHub 備份 → 網頁版／itch.io 自動同步管線**：以 `scripts/export-unity-assets.mjs` 與 `scripts/export-unity-textures.py` 匯出三門市地形聚落（`MikadoTerrain.glb`）、V1.0.9 動漫細節打磨版 BORDER 本部外觀與 350 m 真實頂樓（`BorderHQ_Exterior.glb`）、全 14 層獨立 BORDER 總部室內模型（`Floor_1F.glb`～`Floor_B3.glb`）、`adult-explorer.glb` 角色模型、6 張高解析 PNG BORDER 專屬貼圖與 Unity 左手座標 `hq_manifest.json`；撰寫 Unity 6 URP 17 動漫賽璐璐三階著色器（`BorderCelLit.shader`）、RenderGraph 深度＋法線全螢幕動漫描邊（`BorderAnimeOutlineFeature.cs` + `BorderAnimeOutline.shader`）與三離子全息光幕著色器（`BorderTrionHolo.shader`）；完整移植 20 支 C# 系統（高速移動與蚱蜢、四種子彈／分割／彈道規劃、刀劍連擊招架與六部位損傷、AI 單人實戰與固定靶挑戰、14 層電梯與雙向頂樓傳送、《境界觸發者》軍事戰術終端 UI）及 Unity 編輯器一鍵場景組裝＋WebGL/itch.io ZIP 打包工具（`WorldTriggerProjectBuilder.cs`）；並補齊 `scripts/sync-unity-backup.bat`/`.sh`、更新 `.github/workflows/pages.yml`（自動同步 `unity/WebGLBuild/` 至 `/world-trigger/unity/`）與新增 `.github/workflows/deploy-itch.yml`（`butler` 自動推送 `youhong2006/world-trigger:html5`）。20 支 Unity C# 腳本通過嚴格 C# 9.0 Roslyn 跨檔編譯零警告零錯誤驗證，既有網頁版 172 項測試與 Vite 建置全數通過。 |
| [V1.0.9](https://github.com/youhong2006/world-trigger/tree/V1.0.9) | 2026-12-11 | 以 `V1.0.9` 標籤為準 | 實作 BORDER 內部 RF 頂樓與三門市外部 350 m 真實基地屋頂的雙向直連系統（RF 右側新增附實心鏡頭防穿模氣閘門之「外部基地真實頂樓通道」，主電梯面板同步提供一鍵直出外部 350 m 真實頂樓按鈕；外部 350 m 真實屋頂北側新增大型裝甲「頂樓主電梯間」，可走入光幕或按 F 反向進入內部 RF 電梯廳直達全 14 層）；並嚴格依據《境界觸發者》動漫劇照與官方設定稿全面打磨整座 BORDER 本部外觀與真實 350 m 屋頂：換裝冷白灰預鑄混凝土板塊與 `+` 號接縫貼圖、下層階梯裝甲裙牆與 45° 斜切肩部、連續懸挑頂簷、四角稜堡曲線托座與 5 條垂直狹縫窗＋四隅桁架尖塔、西南側巨型懸臂指揮觀測棟（4×8／4×5 狹縫窗與桁架天線塔）、南／東／西三面原版深藍雙環六角 BORDER 巨型徽章、多層玻璃中庭立面與鋪面、以及外部 350 m 屋頂三大停機坪、10 座防空雙管三離子砲台、銀灰護欄、狙擊掩體、球形雷達罩、重型空調機電與採光百葉（全面採 `InstancedMesh` 合批，並最佳化閒置總覽與修正 `window.__mikado` 診斷欄位）。172 項測試、正式建置與實機瀏覽器雙向傳送／多角度視覺實測全數通過。 |
| [V1.0.8](https://github.com/youhong2006/world-trigger/tree/V1.0.8) | 2026-12-10 | 以 `V1.0.8` 標籤為準 | 全面將遊戲與 BORDER 總部 UI 重構為《境界觸發者》軍事戰術終端機風格（低發光、高精準度、扁平向量）：採用深灰藍半透明底色（`#101B29` 75%–85%）、1px 銳利鋼藍結構線（`#6B8BA4`）、冷白高光（`#EAF6FF`）、低刺眼度青綠實心啟動狀態（`#38E8C6`）與軍事紅 45° 斜紋警戒按鈕／面板（`#E84A4A`），完全移除 Neon Glow／圓角與彈跳動畫；統一採用純直角／45° 切角面板、四角 L 型準星括號 `[ ]`、梯形斜切頁籤、等寬分段方塊三離子槽與斜切箭頭（`>>>>`）觸發器指示條、2px 極細軌道滑桿與直角滑塊、扁平向量切換開關／核取方塊、45° 折線引導線提示框、無厚重底框細線同心圓雷達與十字準星，並將所有動態回饋收斂為 `EaseOutQuart`（`0.12s`）。169 項測試、正式建置與瀏覽器 4 場景視覺實測（零主控台錯誤、零重疊）通過。 |
| [V1.0.7](https://github.com/youhong2006/world-trigger/tree/V1.0.7) | 2026-12-10 | 以 `V1.0.7` 標籤為準 | 依東映官方劇照與原作設定新增剩餘 7 層 BORDER 總部電梯空間（3F B 級觀戰廳＆實況解說室＋標準／戰鬥訓練室、6F 醫務病房＆A 級豪華作戰室含 4.5 疊和室／茶水間與蘋果綠交誼區、8F 入隊典禮大講堂＆廣報部記者會見場、12F 觸發器開發室＆近界民訊問室含單面鏡觀察室、15F 遠征選拔閉鎖環境試驗艙＆A 級 11 畫面監控大廳、RF 頂樓迎擊觀景平台、B3 母觸發器安置室＆地下三離子制御室），總計 14 層完整連通；徹底修正全場椅子坐下反著坐與病床／座椅出口受阻問題；於 `finalize()` 加入靜態方塊 `InstancedMesh` 自動合批（Draw Call 降幅 50–84%）並收斂室內深度精度與消除電梯／樓梯 Z-fighting；補齊 1F BORDER MART、5F Bailout 墊、6F A 級彩蛋互動與網頁 SVG 圖示。169 項測試、正式建置與瀏覽器實測全數通過。 |
| [V1.0.6](https://github.com/youhong2006/world-trigger/tree/V1.0.6) | 2026-12-10 | 以 `V1.0.6` 標籤為準 | 修正進入 BORDER 總部時小地圖 `drawMap()` 讀取 `z.name` 而非 `z.label` 導致例外中斷動畫迴圈與畫面卡死的問題；補齊 `collisionProxy` 代理方法並完成瀏覽器實測驗證（1F 進入移動與 B2 電梯切換移動均正常）。 |
| [V1.0.5](https://github.com/youhong2006/world-trigger/tree/V1.0.5) | 2026-12-10 | 以 `V1.0.5` 標籤為準 | 依動畫設定稿與 9 張實景參考圖全面重製 BORDER 總部內部為 7 層獨立電梯分層空間（1F 大廳＆BORDER MART、2F 三層挑高 C 級排名戰大廳、5F 交誼食堂＆標準作戰室、7F 大型實體射擊場與白色多邊形丘陵、20F 幹部會議室＆立體投影大廳、57F 蜂巢天頂司令本部、B2 地下遠征艇格納庫與停泊大型遠征艇模型），同步升級 SIM-01 虛擬訓練場。 |
| [V1.0.4](https://github.com/youhong2006/world-trigger/tree/V1.0.4) | 2026-12-10 | 以 `V1.0.4` 標籤為準 | 改良城市 BORDER 正面大門與入口廣場；移除進入基地後的巨型內部建築外殼，改為一鏡到底直連走廊中樞，8 座核心處室各自獨立成房無破圖。 |
| [V1.0.3](https://github.com/youhong2006/world-trigger/tree/V1.0.3) | 2026-12-10 | 以 `V1.0.3` 標籤為準 | 修正進入 BORDER 基地後走出返回三門市時，因場景切換分解歐拉角導致角色翻轉倒著走的問題。 |
| [V1.0.2](https://github.com/youhong2006/world-trigger/tree/V1.0.2) | 2026-10-24 | 以 `V1.0.2` 標籤為準 | 恢復主世界開放中庭與原本外觀；室內設施仍在獨立基地世界，保留正門傳送。 |
| [V1.0.1](https://github.com/youhong2006/world-trigger/tree/V1.0.1) | 2026-10-24 | 以 `V1.0.1` 標籤為準 | 城市基地改為實心，正門雙向傳送至獨立 BORDER 世界；重要設施、專用碰撞、電梯及 SIM-01 保留。 |
| [V1.0.0](https://github.com/youhong2006/world-trigger/tree/V1.0.0) | 2026-10-24 | `505ce6c3192da3e7c544a5d7bb554738a9ba78d0` | 初始備份；包含單一大型地下機庫、特殊設施、四處獨立交通核心、中文導覽、問題位置紀錄與網格訓練場。159 項測試及瀏覽器操作檢查通過。 |

[下載最新 V1.0.13 ZIP](https://github.com/youhong2006/world-trigger/archive/refs/tags/V1.0.13.zip)；[下載 itch.io 網頁遊玩包](https://github.com/youhong2006/world-trigger/releases/download/V1.0.11/world-trigger-V1.0.11-itch-html5.zip)；[下載 V1.0.0 ZIP](https://github.com/youhong2006/world-trigger/archive/refs/tags/V1.0.0.zip)。下載後依 README 安裝依賴及啟動。

## 下次修正的發布方式

1. 核對 GitHub 最新版本；下一版預定為 `V1.0.14`。
2. 完成修正，同步更新 `package.json` 及 `package-lock.json` 的套件版本，並在上表新增紀錄。
3. 完成相關驗證，提交程式後建立對應附註標籤，例如 `git tag -a V1.0.14 -m "V1.0.14: 修正內容"`。
4. 上傳提交與標籤，確認 GitHub 備份存在；若有更新網站，再確認 Pages 部署結果。

本次版本規則文件是後補的管理紀錄；`V1.0.0` 直接指向已驗證的遊戲提交 `505ce6c`。
