# PL UoP Brutto–Netto Calc (`pl-pit-netto`)

> Region: **Poland (`PL`)** · Status: **`v001 · Beta`** · [Live App](https://peterkuo.github.io/pl-pit-netto/) · [Web App Directory](https://peterkuo.github.io/webApps/)

A minimalist, 100% local & offline payroll calculator for Polish employment contracts (*Umowa o pracę* — **UoP**), computing exact **Brutto → Netto** and **Netto → Brutto** take-home pay, employee ZUS (`13.71%` with 30× annual cap), NFZ health (`9%`), PIT (`12% / 32%` with `30,000 PLN` tax-free allowance and `120,000 PLN` bracket), **PPK** (`2%` employee + `1.5%` employer), and **Ulga dla młodych** (`< 26` PIT-0 up to `85,528 PLN`).

## Disclaimer

For local calculation reference only — not formal tax or legal advice. Constants reflect Polish UoP payroll rules for **2025–2026** (Ministerstwo Finansów, ZUS, NFZ; review due `2027-01-01`).

## Features

- **Exact Integer-Grosz Engine (`calc.js`)**:
  - **Brutto → Netto** and **Netto → Brutto** reverse solver (with ±2 PLN boundary scan for 1-PLN PIT rounding jumps).
  - **ZUS Employee (13.71%)**: Pension `9.76%` + Disability `1.50%` (capped at 30× annual base: `282,600 PLN` in 2026 / `260,190 PLN` in 2025) + Sickness `2.45%` (uncapped).
  - **NFZ Health (9.00%)**: `9%` of `(Brutto − ZUS)`.
  - **PIT Scale (12% / 32%)**: `30,000 PLN` annual tax-free allowance (`300 PLN/mo` via PIT-2), `120,000 PLN` bracket threshold, `250 PLN` standard or `300 PLN` commuter KUP, full PLN rounding per Ordynacja podatkowa.
  - **Ulga dla młodych (< 26)** & **PPK (2% + 1.5%)**: Independent toggles, automatically showing the exact month in the 12-month projection where the `85,528 PLN` PIT-0 cap, `120,000 PLN` 32% bracket, or 30× ZUS cap is crossed.
- **Payslip Breakdown, 12-Month Schedule, A4 Print & CSV**:
  - Full monthly item-by-item payslip plus employer cost (`~20.48%` ZUS + employer PPK).
  - 12-month Jan–Dec progression table, clean A4 printout (`@media print`), UTF-8 BOM CSV export with formula-injection escaping, and summary copy.
- **Privacy & Offline First**:
  - Zero server uploads, zero external runtime CDNs. Preferences stay in `localStorage`.
  - Full standalone offline HTML (`offline.html`, `Ctrl+S` / `⌘S`).
  - Region-locked bilingual UI (`pl` + `en` with safe fallback to `en`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/pl-pit-netto/`. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Development & Verification

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs pl-pit-netto --strict
node ../webapp-kit/tools/stability-smoke.mjs pl-pit-netto
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
