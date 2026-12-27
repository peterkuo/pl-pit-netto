# pl-pit-netto 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes pl-pit-netto`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs pl-pit-netto --strict` 與 `node ../webapp-kit/tools/stability-smoke.mjs pl-pit-netto`，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。
- 明確同意 Git 與 GH 後才依共用流程存檔並發布。新 App 首發交由常駐「**GH 發布員**」單線建倉、啟用 Pages 與投遞 `directory-queue`（嚴禁個別開發對話自行 `gh repo create`）。

## 本專案特有規格與核准例外

- **(A) 類硬法規／硬格式地區限定（`PL`）**：
  - 地區代碼（ISO 3166-1 alpha-2）：`PL`（`index.html` 標註 `data-region="PL"`，公開清單 `webApps` 標記 `data-region="PL"` 與低調地區徽章）。
  - 依據波蘭 2025–2026《所得稅法》（PIT 12% / 32%、30,000 PLN 免稅額、120,000 PLN 級距、Ulga dla młodych < 26 歲 85,528 PLN 免稅）、ZUS（員工 13.71%，30 倍年薪上限）、NFZ（9%）、PPK（2% + 1.5%）規格打造；`calc.js` 導出機器可讀 `LAW_META`（`reviewDue: '2027-01-01'`）。
- **介面語系豁免（Beta／(A) 類地區限定）**：
  - 依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，Beta 期產品內文 UI **僅提供波蘭文（`pl`）與英文（`en`）**，其餘語系依首選自動回退至 `en`；依 R127 將 `#language` 收折於「？」彈窗頂端。
  - `tools/directory-names.json` 完整維護全部 18 語系簡短名稱並註明波蘭／UoP；摘除 `Beta` 轉正前須補齊全 18 語系 UI 或維持核准豁免並通過 `PERSONA-QA.md`。
- **Beta 發表標記**：目前為 `v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首低調純文字顯示 `v001 · Beta by TaiOne`）。
