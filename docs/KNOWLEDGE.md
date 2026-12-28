# pl-pit-netto 專案知識庫

> 最後壓縮日期：2026-12-28
> 本檔為 `pl-pit-netto` 專案專屬知識（純標準 Markdown、隨專案 Git 保存）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓在波蘭工作或招募的員工與人資，在純本機離線單頁工具中，即時精算波蘭 **Umowa o pracę (UoP)** 的 `Brutto ↔ Netto` 實領、ZUS、NFZ、PIT 12%/32%、PPK 與 26 歲以下免稅，並一眼看穿全年 12 個月何時跨過 85,528 zł、120,000 zł 與 30 倍 ZUS 上限。

### 🏛️ 不可動憲法原則
- **(A) 類硬法規地區限定（`PL`）**：僅適用波蘭 UoP 稅制，`index.html` 標記 `data-region="PL"`；Beta 期僅維護 `pl` + `en`（其餘語系回退 `en`），`tools/directory-names.json` 維持全 18 語系。
- **100% 本機零上傳**：所有薪資數字與偏好只存瀏覽器 `localStorage`，絕不寫入網址或外部請求。
- **法規與免責雙錨點（R130）**：純邏輯檔導出 `LAW_META`，過 `reviewDue` 顯示低調黃條提醒仍保持開放試算；結果區旁與「？」內皆具免責三要素。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-28`（第三期產線派工規格）：「Poland UoP payroll: ZUS employee 13.71%, NFZ health 9%, PIT 12%/32% (PLN 30k tax-free, PLN 120k threshold), PPK 2%, and Ulga dla młodych (<26 exempt up to PLN 85,528)」

## 💡 第二層：給人看的技術真相與決策依據

- **2026-12-28｜波蘭 PIT 整數 PLN 捨入造成的反推非單調區間**：波蘭《稅務條例》（Ordynacja podatkowa Art. 63 § 1）規定 PIT 稅基與每月預扣稅額均四捨五入至**整數 1 PLN（100 groszy）**。因此 `Netto(Brutto)` 在跨 1 PLN 稅額跳階點會出現 ±100 gr 鋸齒（兩個相距約 1.27 PLN 的 Brutto 可能產出完全相同的 Netto）。純二分搜尋可能停在較高的重複值，須在結果附近掃描 ±200 gr 優先選取整數 PLN 且較低的 Brutto。
- **2026-12-28｜PPK 雇主提撥與 Ulga dla młodych 口徑**：雇主提撥 PPK（1.5%）計入員工 PIT 應稅所得（增加稅基，不增加 ZUS/NFZ 基數），員工提撥 PPK（2%）則於稅後自 Netto 扣除；`<26` 歲 PIT-0 免稅僅免除 PIT（上限 85,528 PLN/年），UoP 的 ZUS 13.71% 與 NFZ 9% 仍照常扣繳，且歸屬於免稅所得的 ZUS 不可再列為應稅所得減項。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-28`｜全引擎以整數 grosze（`1 PLN = 100 gr`）運算，確保每個月與全年都嚴格滿足 `netto + zusTotal + nfz + pitAdvance + ppkEmployee === brutto` 零尾差守恆。
- `2026-12-28`｜桌機 `1280×800` 將 `#controlsCard` 跨 `grid-row: 1 / span 2`、`#disclaimerShort` 擺於左欄底部、右欄放置 `#heroCard` 與含子分頁的 `#detailCard`，使全頁剛好壓在 `800px` 內（`shRatio = 1.00`）。

### 踩坑與解法
- `2026-12-28`｜手機 `390×844` 12 個月表格若擺 7 欄帶 ` zł` 尾綴會把關鍵 `Netto` 裁出螢幕外；改為把 `Netto` 移至 `Mo` 旁第 2 欄、移除多餘 ` zł` 尾綴（改在表頭標示單位）、未開啟 PPK 時自動隱藏 PPK 欄並配 `.sticky-col` + 右緣漸層遮罩，讓手機一屏完整看見 `Mo / Netto / Brutto / ZUS / NFZ / PIT`。
- `2026-12-28`｜`--top-gap: 24px` 在手機會觸發 `stability-lint` `css-top-gap-double-safe-area` 警告；於 `@media (max-width: 600px)` 收斂為 `--top-gap: 10px` 後達 0 error / 0 warn。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）

- 2026-12-28 · v002 · 反推忽略月薪上限和整元 PIT 跳階。先驗可達性再掃描相鄰分位，回代一月實領，5783.91 對應 8000，500000 不列答案或匯出。 同步 PPK 參數，標註一月薪資口徑並阻擋無效提繳率。
