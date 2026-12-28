# pl-pit-netto 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-28（第三期國家特化 App 產線首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · 地區代碼（ISO 3166-1 alpha-2）：`PL`（`index.html` 標記 `data-region="PL"`；公開清單 `webApps` 須標記 `data-region="PL"`）。
- **適用範圍與豁免**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，Beta 期內文 UI 採波蘭文（`pl`）＋英文（`en`），其餘語系自動回退 `en`；依 **R127** 將 `#language` 收進「？」彈窗頂端，維持手機頂列單行 `≤ 56px`。`tools/directory-names.json` 已填齊全部 18 語系公開名稱。
- **法規常數與免責（R130）**：`calc.js` 導出 `LAW_META = { region: 'PL', taxYear: '2025-2026', effectiveFrom: '2025-01-01', reviewDue: '2027-01-01', authority: 'Ministerstwo Finansów / ZUS / NFZ (Poland)', officialUrl: 'https://www.podatki.gov.pl/pit/' }`，並以 `Date.UTC()` 自動偵測 `reviewDue` 過期顯示低調黃條（仍開放試算）。結果區緊鄰處與「？」彈窗皆具備免責三要素。
- **R053 / R110 導流位置**：薪資屬個人敏感試算，依 R053 將 `#share` 收進「？」彈窗頂端；依 R110 將 `#moreApps` 放於「？」彈窗底部，主頁零導離連結。

## 預覽編號與評審團 2.1 分數

- **版號**：`v001`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- **獨立評審團 2.1 評分**：**93 / 100（零 P0/P1）**（第 1 輪 86 分修繕桌機首屏捲動與手機 12 月份表裁字後，第 2 輪達 93 分；另微調 `#toast` 頂部錨點、`#undoBtn` 44px 熱區、`dialog form` sticky 頂列與 `#resetBtn` 右對齊）。
- **歷史版本**：首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 發布狀態（GH 單線解耦 R181）

- **目前狀態**：已完成本機乾淨提交、登記 Local `catalog.mjs` 與釋放鎖，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 18 語系一句話自然簡介草稿（`R040` 公開清單用）

- **en**：Calculate Polish UoP Brutto–Netto pay, ZUS 13.71%, NFZ 9%, PIT 12%/32%, PPK, and under-26 relief offline.
- **zh-TW**：波蘭 UoP 勞動契約 Brutto–Netto 實領試算，完整涵蓋 ZUS、NFZ、PIT 12%/32%、PPK 與 26 歲以下免稅。
- **zh-CN**：波兰 UoP 劳动合同 Brutto–Netto 实领试算，涵盖 ZUS、NFZ、PIT 12%/32%、PPK 与 26 岁以下免税。
- **ja**：ポーランド UoP 雇用の額面・手取り計算（ZUS 13.71%・NFZ 9%・PIT 12%/32%・PPK・26歳未満非課税対応）。
- **ko**：폴란드 UoP 근로계약 세전·세후 실수령액 계산기(ZUS 13.71%, NFZ 9%, PIT 12%/32%, PPK, 26세 미만 비과세).
- **es**：Calcula el salario Brutto–Netto UoP en Polonia con ZUS, NFZ 9%, PIT 12%/32%, PPK y exención menor de 26 años.
- **pt**：Calcule o salário Brutto–Netto UoP na Polônia com ZUS, NFZ 9%, PIT 12%/32%, PPK e isenção abaixo de 26 anos.
- **fr**：Calculez le salaire brut-net UoP en Pologne (ZUS 13,71 %, NFZ 9 %, PIT 12 %/32 %, PPK et exonération moins de 26 ans).
- **de**：Polen-UoP-Gehaltsrechner (Brutto–Netto) mit ZUS 13,71 %, NFZ 9 %, PIT 12 %/32 %, PPK & U26-Befreiung.
- **it**：Calcola lo stipendio lordo-netto UoP in Polonia con ZUS, NFZ 9%, PIT 12%/32%, PPK ed esenzione under 26.
- **ru**：Калькулятор зарплаты UoP в Польше (Brutto–Netto): ZUS 13,71%, NFZ 9%, PIT 12%/32%, PPK и льгота до 26 лет.
- **tr**：Polonya UoP maaş hesaplayıcı: ZUS %13,71, NFZ %9, PIT %12/%32, PPK ve 26 yaş altı muafiyeti.
- **ar**：حاسبة صافي راتب عقد العمل UoP في بولندا شاملة ZUS والتأمين الصحي وضريبة الدخل وPPK وإعفاء دون 26 عامًا.
- **hi**：पोलैंड UoP वेतन (Brutto–Netto) कैलकुलेटर: ZUS 13.71%, NFZ 9%, PIT 12%/32%, PPK व <26 छूट।
- **bn**：পোল্যান্ড UoP বেতন ক্যালকুলেটর: ZUS 13.71%, NFZ 9%, PIT 12%/32%, PPK ও ২৬ বছরের নিচে করমুক্ত সুবিধা।
- **id**：Hitung gaji Brutto–Netto kontrak UoP Polandia lengkap dengan ZUS, NFZ 9%, PIT 12%/32%, PPK, dan bebas pajak <26.
- **vi**：Tính lương Brutto–Netto hợp đồng UoP tại Ba Lan (ZUS 13,71%, NFZ 9%, PIT 12%/32%, PPK và miễn thuế dưới 26 tuổi).
- **th**：คำนวณเงินเดือนสุทธิสัญญา UoP ในโปแลนด์ ครบทั้ง ZUS 13.71%, NFZ 9%, PIT 12%/32%, PPK และยกเว้นภาษีอายุน้อยกว่า 26 ปี

## 本機預覽、測試與驗證指令

```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs pl-pit-netto --strict
node ../webapp-kit/tools/stability-smoke.mjs pl-pit-netto
node tools/preview.mjs
```

## 已測項目與結果

- `node --test tools/verify.mjs`：20/20 PASS（`LAW_META`、UTC 過期檢查、整數 grosze 零尾差、PPK、`<26` 85,528 PLN 跨月、32% 門檻與 30× 上限、`Netto → Brutto` 反推、CSV BOM 與公式跳脫、`pl`/`en` 雙語與回退、離線單檔、`sw.js` 快取、18 語公開名稱）
- `node ../webapp-kit/tools/stability-lint.mjs pl-pit-netto --strict`：PASS（0 error, 0 warn）
- `node ../webapp-kit/tools/stability-smoke.mjs pl-pit-netto`：PASS（8/8 gates）
- 無頭 Edge 實測截圖：`1280×800` 單屏收盡（`shRatio = 1.00`，`headerHeight = 44px`）、`390×844` 雙頁籤無溢位（`headerHeight = 45px`、`shRatio = 1.38` / `1.00`）。

## 已知限制與下一步

- 待 GH 發布員統一建倉、啟用 Pages 與投遞 `directory-queue`。
- 摘 `Beta` 轉正前須執行 `PERSONA-QA.md` 黑盒驗貨並評估是否補齊全 18 語系 UI。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T16:55:14.554Z
- **GitHub 儲存庫**：https://github.com/peterkuo/pl-pit-netto（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pl-pit-netto/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs pl-pit-netto --sync --queue` 投遞至 `webApps` 待合批收錄。

## 2026-12-28 · v002 Beta · 修繕交接

- 反推忽略月薪上限和整元 PIT 跳階。先驗可達性再掃描相鄰分位，回代一月實領，5783.91 對應 8000，500000 不列答案或匯出。 同步 PPK 參數，標註一月薪資口徑並阻擋無效提繳率。
- 保留 v001 歷史及 Beta 語系，修復版僅本機提交。待獨立驗收通過後由發布員更新 Pages 與上架。
- verify 與回歸 21 項通過，strict lint 0 error / 0 warn，smoke 8/8。Edge 1280×800、390×844 觸控模擬與單檔截圖，2.1 內評 92 分，零 P0／P1。
- R105、R110、R099、R053、R203 通過。輸入即算，反推切一次方向。手機薪資單與一月反推一致，PPK 無效停算。
