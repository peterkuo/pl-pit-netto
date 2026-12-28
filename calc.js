'use strict';

// Poland UoP (Umowa o pracę) Brutto-Netto & PIT Payroll Calculation Engine
// Statutory rates (2025-2026):
// - ZUS Employee: Emerytalna 9.76% + Rentowa 1.50% (both capped at 30x avg wage) + Chorobowa 2.45% (uncapped) = 13.71%
// - NFZ Health: 9.00% of (Brutto - ZUS Employee)
// - PIT Scale: 12% up to 120,000 PLN tax base, 32% above 120,000 PLN
// - Kwota wolna: 30,000 PLN/year (PIT-2 reducing amount: 300 PLN/month)
// - KUP: 250 PLN/month (standard) or 300 PLN/month (commuter / podwyższone)
// - Ulga dla młodych (<26): PIT-0 up to 85,528 PLN/year gross revenue
// - PPK: 2.0% employee (0.5%-4.0%), 1.5% employer (1.5%-4.0%, taxable for PIT)
// - Employer ZUS: 9.76% + 6.50% (capped 30x) + 1.67% + 2.45% + 0.10% = 20.48%

const LAW_META = Object.freeze({
  region: 'PL',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Ministerstwo Finansów / ZUS / NFZ (Poland)',
  officialUrl: 'https://www.podatki.gov.pl/pit/'
});

const YEAR_PARAMS = Object.freeze({
  2026: Object.freeze({
    year: 2026,
    zusCapGrosze: 28_260_000, // 282,600.00 PLN (30 x 9,420 PLN)
    minWageGrosze: 480_600    // 4,806.00 PLN
  }),
  2025: Object.freeze({
    year: 2025,
    zusCapGrosze: 26_019_000, // 260,190.00 PLN (30 x 8,673 PLN)
    minWageGrosze: 466_600    // 4,666.00 PLN
  })
});

const RATES = Object.freeze({
  empEmerytalnaBps: 976,   // 9.76%
  empRentowaBps: 150,      // 1.50%
  empChorobowaBps: 245,    // 2.45%
  nfzBps: 900,             // 9.00%
  pitRate1Bps: 1200,       // 12.00%
  pitRate2Bps: 3200,       // 32.00%
  pitThresholdGrosze: 12_000_000, // 120,000.00 PLN
  pit0LimitGrosze: 8_552_800,     // 85,528.00 PLN
  pit2MonthlyGrosze: 30_000,      // 300.00 PLN/month (30,000 * 12% / 12)
  kupStandardGrosze: 25_000,      // 250.00 PLN
  kupCommuterGrosze: 30_000,      // 300.00 PLN
  erEmerytalnaBps: 976,    // 9.76%
  erRentowaBps: 650,       // 6.50%
  erWypadkowaBps: 167,     // 1.67% standard
  erFpBps: 245,            // 2.45%
  erFgspBps: 10            // 0.10%
});

const MAX_GROSZE = 50_000_000; // 500,000.00 PLN/month upper bound

function isLawReviewOverdue(now = new Date()) {
  const [y, m, d] = LAW_META.reviewDue.split('-').map(Number);
  const dueUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return todayUtc > dueUtc;
}

function clampGrosze(val, fallback = 1_000_000) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_GROSZE, Math.max(0, Math.round(n)));
}

function roundToFullPlnGrosze(grosze) {
  return Math.round(grosze / 100) * 100;
}

function applyBps(amountGrosze, bps) {
  return Math.round((amountGrosze * bps) / 10000);
}

function normalizeConfig(input = {}) {
  const year = input.year === 2025 ? 2025 : 2026;
  const direction = input.direction === 'netto' ? 'netto' : 'brutto';
  const amountGrosze = clampGrosze(input.amountGrosze, 1_000_000);
  const youngRelief = Boolean(input.youngRelief);
  const ppkEnabled = Boolean(input.ppkEnabled);
  const ppkEmpBps = Number.isFinite(Number(input.ppkEmpBps))
    ? Math.min(400, Math.max(50, Math.round(Number(input.ppkEmpBps))))
    : 200;
  const ppkErBps = Number.isFinite(Number(input.ppkErBps))
    ? Math.min(400, Math.max(150, Math.round(Number(input.ppkErBps))))
    : 150;
  const kupCommuter = Boolean(input.kupCommuter);
  const pit2Mode = input.pit2Mode === 'none' ? 'none' : input.pit2Mode === 'half' ? 'half' : 'full';
  return {
    year,
    direction,
    amountGrosze,
    youngRelief,
    ppkEnabled,
    ppkEmpBps,
    ppkErBps,
    kupCommuter,
    pit2Mode
  };
}

function pit2GroszeForMode(mode) {
  if (mode === 'none') return 0;
  if (mode === 'half') return 15_000;
  return RATES.pit2MonthlyGrosze;
}

function computeMonthFromBrutto(bruttoGrosze, cfg, cum = { ytdZusBase: 0, ytdPit0Used: 0, ytdTaxBase: 0 }) {
  const gross = clampGrosze(bruttoGrosze, 0);
  const yearSpec = YEAR_PARAMS[cfg.year] || YEAR_PARAMS[2026];

  // 1. ZUS Employee (capped at 30x for emerytalna + rentowa)
  const capRemaining = Math.max(0, yearSpec.zusCapGrosze - cum.ytdZusBase);
  const cappedBase = Math.min(gross, capRemaining);
  const zusCapHit = gross > capRemaining;

  const emerytalna = applyBps(cappedBase, RATES.empEmerytalnaBps);
  const rentowa = applyBps(cappedBase, RATES.empRentowaBps);
  const chorobowa = applyBps(gross, RATES.empChorobowaBps);
  const zusTotal = emerytalna + rentowa + chorobowa;

  // 2. NFZ Health (9% of Brutto - ZUS)
  const healthBase = Math.max(0, gross - zusTotal);
  const nfz = applyBps(healthBase, RATES.nfzBps);

  // 3. PPK
  const ppkEmployee = cfg.ppkEnabled ? applyBps(gross, cfg.ppkEmpBps) : 0;
  const ppkEmployer = cfg.ppkEnabled ? applyBps(gross, cfg.ppkErBps) : 0;

  // 4. PIT Revenue & Ulga dla młodych (<26, up to 85,528 PLN/yr)
  const totalPitRevenue = gross + ppkEmployer;
  let pit0Used = 0;
  let taxableRevenue = totalPitRevenue;
  if (cfg.youngRelief) {
    const pit0Remaining = Math.max(0, RATES.pit0LimitGrosze - cum.ytdPit0Used);
    pit0Used = Math.min(totalPitRevenue, pit0Remaining);
    taxableRevenue = totalPitRevenue - pit0Used;
  }

  // ZUS attributable to PIT-exempt revenue is not tax-deductible (Art. 26 ust. 1 pkt 2)
  let deductibleZus = 0;
  if (taxableRevenue > 0 && gross > 0) {
    if (pit0Used === 0) {
      deductibleZus = zusTotal;
    } else {
      const taxableGrossPortion = Math.max(0, gross - pit0Used);
      deductibleZus = Math.round((zusTotal * taxableGrossPortion) / gross);
    }
  }

  const rawKup = cfg.kupCommuter ? RATES.kupCommuterGrosze : RATES.kupStandardGrosze;
  const effectiveKup = taxableRevenue > 0 ? Math.min(rawKup, Math.max(0, taxableRevenue - deductibleZus)) : 0;
  const taxBase = taxableRevenue > 0
    ? Math.max(0, roundToFullPlnGrosze(taxableRevenue - deductibleZus - effectiveKup))
    : 0;

  // 5. Progressive PIT (12% up to 120,000 PLN, 32% above)
  const beforeTaxBase = cum.ytdTaxBase;
  const afterTaxBase = beforeTaxBase + taxBase;
  let grossTax = 0;
  let bracket = cfg.youngRelief && taxableRevenue === 0 ? 'pit0' : '12';

  if (taxBase > 0) {
    if (afterTaxBase <= RATES.pitThresholdGrosze) {
      grossTax = applyBps(taxBase, RATES.pitRate1Bps);
      bracket = '12';
    } else if (beforeTaxBase >= RATES.pitThresholdGrosze) {
      grossTax = applyBps(taxBase, RATES.pitRate2Bps);
      bracket = '32';
    } else {
      const part12 = RATES.pitThresholdGrosze - beforeTaxBase;
      const part32 = taxBase - part12;
      grossTax = applyBps(part12, RATES.pitRate1Bps) + applyBps(part32, RATES.pitRate2Bps);
      bracket = '12/32';
    }
  }

  const pit2Applied = taxableRevenue > 0 ? pit2GroszeForMode(cfg.pit2Mode) : 0;
  const pitAdvance = taxableRevenue > 0
    ? Math.max(0, roundToFullPlnGrosze(grossTax - pit2Applied))
    : 0;

  // 6. Netto (zero-leak integer identity: netto + zusTotal + nfz + pitAdvance + ppkEmployee === gross)
  const netto = gross - zusTotal - nfz - pitAdvance - ppkEmployee;

  // 7. Employer Cost
  const erEmerytalna = applyBps(cappedBase, RATES.erEmerytalnaBps);
  const erRentowa = applyBps(cappedBase, RATES.erRentowaBps);
  const erWypadkowa = applyBps(gross, RATES.erWypadkowaBps);
  const erFp = applyBps(gross, RATES.erFpBps);
  const erFgsp = applyBps(gross, RATES.erFgspBps);
  const employerZus = erEmerytalna + erRentowa + erWypadkowa + erFp + erFgsp;
  const employerTotal = gross + employerZus + ppkEmployer;

  return {
    brutto: gross,
    emerytalna,
    rentowa,
    chorobowa,
    zusTotal,
    healthBase,
    nfz,
    ppkEmployee,
    ppkEmployer,
    pit0Used,
    taxableRevenue,
    deductibleZus,
    kup: effectiveKup,
    taxBase,
    grossTax,
    pit2Applied,
    pitAdvance,
    netto,
    employerZus,
    employerTotal,
    bracket,
    zusCapHit,
    nextCum: {
      ytdZusBase: cum.ytdZusBase + cappedBase,
      ytdPit0Used: cum.ytdPit0Used + pit0Used,
      ytdTaxBase: afterTaxBase
    }
  };
}

function solveBruttoForNetto(targetNettoGrosze, cfg) {
  if (targetNettoGrosze > MAX_GROSZE || computeMonthFromBrutto(MAX_GROSZE, cfg).netto < targetNettoGrosze) return null;
  const target = clampGrosze(targetNettoGrosze, 0);
  if (target === 0) return 0;
  let lo = target;
  let hi = Math.min(MAX_GROSZE, Math.max(target * 2 + 100_000, 100_000));
  while (hi < MAX_GROSZE && computeMonthFromBrutto(hi, cfg).netto < target) {
    hi = Math.min(MAX_GROSZE, hi * 2);
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const res = computeMonthFromBrutto(mid, cfg);
    if (res.netto < target) lo = mid + 1;
    else hi = mid;
  }
  // Because Polish PIT advances step in 1 PLN (100 gr) increments, scan +-2 PLN
  // around the binary-search boundary to pick the best exact/clean Brutto.
  let bestG = lo;
  let bestDiff = Math.abs(computeMonthFromBrutto(lo, cfg).netto - target);
  const scanMin = Math.max(0, lo - 200);
  const scanMax = Math.min(MAX_GROSZE, lo + 200);
  for (let g = scanMin; g <= scanMax; g++) {
    const diff = computeMonthFromBrutto(g, cfg).netto - target;
    if (diff < 0) continue;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestG = g;
    } else if (diff === bestDiff) {
      const gClean = g % 100 === 0;
      const bestClean = bestG % 100 === 0;
      if ((gClean && !bestClean) || (gClean === bestClean && g < bestG)) {
        bestG = g;
      }
    }
  }
  return computeMonthFromBrutto(bestG, cfg).netto >= target ? bestG : null;
}

function calculatePayroll(input = {}) {
  const cfg = normalizeConfig(input);
  const monthlyBrutto = cfg.direction === 'netto'
    ? solveBruttoForNetto(cfg.amountGrosze, cfg)
    : cfg.amountGrosze;

  if (monthlyBrutto === null || input.amountGrosze > MAX_GROSZE) return {config:cfg,unreachable:true};
  let cum = { ytdZusBase: 0, ytdPit0Used: 0, ytdTaxBase: 0 };
  const months = [];
  let pit0ExhaustedMonth = null;
  let bracket32Month = null;
  let zusCapMonth = null;

  const totals = {
    brutto: 0,
    zusTotal: 0,
    nfz: 0,
    pitAdvance: 0,
    ppkEmployee: 0,
    ppkEmployer: 0,
    netto: 0,
    employerTotal: 0
  };

  for (let m = 1; m <= 12; m++) {
    const row = computeMonthFromBrutto(monthlyBrutto, cfg, cum);
    row.month = m;
    months.push(row);
    cum = row.nextCum;

    if (cfg.youngRelief && pit0ExhaustedMonth === null && row.taxableRevenue > 0) {
      pit0ExhaustedMonth = m;
    }
    if (bracket32Month === null && (row.bracket === '32' || row.bracket === '12/32')) {
      bracket32Month = m;
    }
    if (zusCapMonth === null && row.zusCapHit) {
      zusCapMonth = m;
    }

    totals.brutto += row.brutto;
    totals.zusTotal += row.zusTotal;
    totals.nfz += row.nfz;
    totals.pitAdvance += row.pitAdvance;
    totals.ppkEmployee += row.ppkEmployee;
    totals.ppkEmployer += row.ppkEmployer;
    totals.netto += row.netto;
    totals.employerTotal += row.employerTotal;
  }

  return {
    config: cfg,
    yearSpec: YEAR_PARAMS[cfg.year],
    monthly: months[0],
    months,
    totals,
    milestones: {
      pit0ExhaustedMonth,
      bracket32Month,
      zusCapMonth
    }
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  if (/[",\n\r]/.test(safe)) return '"' + safe.replaceAll('"', '""') + '"';
  return safe;
}

function buildPayrollCsv(result, headers) {
  const cols = headers || ['Month', 'Brutto (PLN)', 'ZUS (PLN)', 'NFZ (PLN)', 'PIT (PLN)', 'PPK Emp (PLN)', 'Netto (PLN)', 'Employer Cost (PLN)'];
  const fmt = g => (g / 100).toFixed(2);
  const lines = [cols.map(escapeCsvCell).join(',')];
  for (const r of result.months) {
    lines.push([
      r.month,
      fmt(r.brutto),
      fmt(r.zusTotal),
      fmt(r.nfz),
      fmt(r.pitAdvance),
      fmt(r.ppkEmployee),
      fmt(r.netto),
      fmt(r.employerTotal)
    ].map(escapeCsvCell).join(','));
  }
  lines.push([
    'TOTAL',
    fmt(result.totals.brutto),
    fmt(result.totals.zusTotal),
    fmt(result.totals.nfz),
    fmt(result.totals.pitAdvance),
    fmt(result.totals.ppkEmployee),
    fmt(result.totals.netto),
    fmt(result.totals.employerTotal)
  ].map(escapeCsvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    YEAR_PARAMS,
    RATES,
    MAX_GROSZE,
    isLawReviewOverdue,
    clampGrosze,
    roundToFullPlnGrosze,
    normalizeConfig,
    computeMonthFromBrutto,
    solveBruttoForNetto,
    calculatePayroll,
    escapeCsvCell,
    buildPayrollCsv
  };
}
