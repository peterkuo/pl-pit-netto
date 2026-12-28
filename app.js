'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'pl-pit-netto.language';
const stateStorageKey = 'pl-pit-netto.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  year: 2026,
  direction: 'brutto',
  amountGrosze: 1_000_000, // 10,000.00 PLN realistic starter example
  youngRelief: false,
  ppkEnabled: false,
  ppkEmpBps: 200,
  ppkErBps: 150,
  kupCommuter: false,
  pit2Mode: 'full'
});

let state = loadSavedState();
let lastUndoState = null;
let toastTimer = 0;

function loadSavedState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return normalizeConfig(parsed);
  } catch {
    try { localStorage.removeItem(stateStorageKey); } catch {}
    return { ...DEFAULT_STATE };
  }
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function showToast(message, undoSnapshot = null, durationMs = 2600) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoSnapshot) {
    lastUndoState = undoSnapshot;
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else {
    lastUndoState = null;
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

undoBtn.onclick = () => {
  if (!lastUndoState) return;
  state = normalizeConfig(lastUndoState);
  lastUndoState = null;
  saveState();
  syncInputsFromState();
  render();
  showToast(currentMessages().restored);
};

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function currentMessages() {
  return messages[currentLang()] || messages.en;
}

function formatPln(grosze) {
  const neg = grosze < 0;
  const abs = Math.abs(Math.round(grosze));
  const pln = Math.floor(abs / 100);
  const gr = String(abs % 100).padStart(2, '0');
  const intStr = String(pln).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '−' : ''}${intStr},${gr} zł`;
}

function translate() {
  const code = currentLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key] !== undefined) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'pl-pit-netto', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = currentMessages();
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function syncInputsFromState() {
  el('dirBrutto').setAttribute('aria-pressed', String(state.direction === 'brutto'));
  el('dirNetto').setAttribute('aria-pressed', String(state.direction === 'netto'));
  el('amountInput').value = (state.amountGrosze / 100).toFixed(state.amountGrosze % 100 === 0 ? 0 : 2);
  el('youngToggle').setAttribute('aria-pressed', String(state.youngRelief));
  el('ppkToggle').setAttribute('aria-pressed', String(state.ppkEnabled));
  el('kupSelect').value = state.kupCommuter ? '300' : '250';
  el('pit2Select').value = state.pit2Mode;
  el('yearSelect').value = String(state.year);
  el('ppkEmpInput').value = (state.ppkEmpBps / 100).toFixed(2);
  el('ppkErInput').value = (state.ppkErBps / 100).toFixed(2);
  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.preset) * 100 === state.amountGrosze));
  }
}

function renderPayslip(m, cfg, t) {
  const rows = [
    { label: t.rowBrutto, rate: '100%', val: m.brutto, cls: 'row-strong' },
    { label: t.rowEmerytalna, rate: '9.76%', val: -m.emerytalna },
    { label: t.rowRentowa, rate: '1.50%', val: -m.rentowa },
    { label: t.rowChorobowa, rate: '2.45%', val: -m.chorobowa },
    { label: t.rowZusSum, rate: '13.71%', val: -m.zusTotal, cls: 'row-strong' },
    { label: t.rowHealthBase, rate: 'Brutto − ZUS', val: m.healthBase, cls: 'row-muted' },
    { label: t.rowNfz, rate: '9.00%', val: -m.nfz },
    { label: t.rowKup, rate: cfg.kupCommuter ? '300 zł' : '250 zł', val: m.kup, cls: 'row-muted' }
  ];
  if (cfg.ppkEnabled) {
    rows.push({
      label: t.rowPpkErTax,
      rate: `${(cfg.ppkErBps / 100).toFixed(1)}%`,
      val: m.ppkEmployer,
      cls: 'row-muted'
    });
  }
  rows.push(
    { label: t.rowTaxBase, rate: 'PLN', val: m.taxBase, cls: 'row-muted' },
    { label: t.rowPit2, rate: cfg.pit2Mode === 'none' ? '0 zł' : cfg.pit2Mode === 'half' ? '150 zł' : '300 zł', val: m.pit2Applied, cls: 'row-muted' },
    { label: t.rowPitAdvance, rate: m.bracket === 'pit0' ? '0% (PIT-0)' : m.bracket === '32' ? '32%' : m.bracket === '12/32' ? '12% / 32%' : '12%', val: -m.pitAdvance }
  );
  if (cfg.ppkEnabled) {
    rows.push({
      label: t.rowPpkEmp,
      rate: `${(cfg.ppkEmpBps / 100).toFixed(1)}%`,
      val: -m.ppkEmployee
    });
  }
  rows.push(
    { label: t.rowNetto, rate: m.brutto > 0 ? `${((m.netto / m.brutto) * 100).toFixed(1)}%` : '0%', val: m.netto, cls: 'row-accent' },
    { label: t.rowErZus, rate: '~20.48%', val: m.employerZus, cls: 'row-muted' },
    { label: t.rowErTotal, rate: 'Super Brutto', val: m.employerTotal, cls: 'row-strong' }
  );

  const body = el('payslipBody');
  body.textContent = '';
  for (const r of rows) {
    const tr = document.createElement('tr');
    if (r.cls) tr.className = r.cls;
    const td1 = document.createElement('td');
    td1.textContent = r.label;
    const td2 = document.createElement('td');
    td2.textContent = r.rate;
    const td3 = document.createElement('td');
    td3.className = 'num-col';
    td3.dir = 'ltr';
    td3.textContent = formatPln(r.val);
    tr.append(td1, td2, td3);
    body.append(tr);
  }
}

function formatNum(grosze) {
  const neg = grosze < 0;
  const abs = Math.abs(Math.round(grosze));
  const pln = Math.floor(abs / 100);
  const gr = String(abs % 100).padStart(2, '0');
  const intStr = String(pln).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '−' : ''}${intStr},${gr}`;
}

function renderSchedule(res, t) {
  const table = el('yearTable');
  const tbody = el('scheduleBody');
  const tfoot = el('scheduleFoot');
  table.classList.toggle('hide-ppk', !res.config.ppkEnabled);
  const scroller = table.closest('.table-scroll');
  if (scroller) {
    requestAnimationFrame(() => {
      scroller.classList.toggle('has-overflow', scroller.scrollWidth > scroller.clientWidth + 2);
    });
  }
  tbody.textContent = '';
  tfoot.textContent = '';

  for (const row of res.months) {
    const tr = document.createElement('tr');
    const isMilestone = row.month === res.milestones.pit0ExhaustedMonth ||
      row.month === res.milestones.bracket32Month ||
      row.month === res.milestones.zusCapMonth;
    if (isMilestone) tr.className = 'is-milestone';

    const cells = [
      String(row.month),
      formatNum(row.netto),
      formatNum(row.brutto),
      formatNum(row.zusTotal),
      formatNum(row.nfz),
      formatNum(row.pitAdvance),
      formatNum(row.ppkEmployee)
    ];
    cells.forEach((val, idx) => {
      const td = document.createElement('td');
      if (idx === 0) td.className = 'sticky-col';
      if (idx > 0) {
        td.className = idx === 6 ? 'num-col ppk-col' : 'num-col';
        td.dir = 'ltr';
      }
      td.textContent = val;
      tr.append(td);
    });
    tbody.append(tr);
  }

  const trFoot = document.createElement('tr');
  const footCells = [
    t.colTotal,
    formatNum(res.totals.netto),
    formatNum(res.totals.brutto),
    formatNum(res.totals.zusTotal),
    formatNum(res.totals.nfz),
    formatNum(res.totals.pitAdvance),
    formatNum(res.totals.ppkEmployee)
  ];
  footCells.forEach((val, idx) => {
    const td = document.createElement('td');
    if (idx === 0) td.className = 'sticky-col';
    if (idx > 0) {
      td.className = idx === 6 ? 'num-col ppk-col' : 'num-col';
      td.dir = 'ltr';
    }
    td.textContent = val;
    trFoot.append(td);
  });
  tfoot.append(trFoot);
}

let lastResult = null;

function render() {
  const t = currentMessages();
  const res = calculatePayroll(state);
  lastResult = res;
  const m = res.monthly;

  // Cross-year reviewDue warning (R130)
  const warnBox = el('lawReviewWarn');
  if (isLawReviewOverdue(new Date())) {
    warnBox.textContent = t.reviewWarn.replace('{due}', LAW_META.reviewDue);
    warnBox.hidden = false;
  } else {
    warnBox.hidden = true;
  }

  // Direction-aware labels
  const isNettoMode = state.direction === 'netto';
  el('amountLabel').textContent = isNettoMode ? t.amountLabelNetto : t.amountLabelBrutto;
  el('amountSub').textContent = isNettoMode ? t.amountSubNetto : t.amountSubBrutto;
  const limits = {
  "amountInput": [
    0,
    500000,
    2
  ],
  "ppkEmpInput": [
    0.5,
    4,
    2
  ],
  "ppkErInput": [
    1.5,
    4,
    2
  ]
};

    let fieldError = '';
    for (const [id, [min, max, digits]] of Object.entries(limits)) {
      const input = el(id);
      const value = input.value.trim().replace(',', '.');
      const invalid = !input.disabled && (!/^\d+(?:\.\d+)?$/.test(value)
        || (value.split('.')[1]?.length || 0) > digits || Number(value) < min || Number(value) > max);
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid && !fieldError) {
        const label = input.labels?.[0]?.textContent.trim() || id;
        const hint = document.documentElement.lang.startsWith('en') ? 'Check' : 'Sprawdź pole';
        fieldError = hint + ' · ' + label + ' · ' + min + '–' + max + (digits ? ' · Δ ' + 10 ** -digits : ' · Δ 1');
      }
    }
    const amountIssue = Boolean(fieldError || res.unreachable);
  document.body.classList.toggle('amount-blocked', amountIssue);
  el('amountError').hidden = !amountIssue;
  for (const button of document.querySelectorAll('#copySummary,#copyBtn,#copySummaryBtn,#exportCsv,#exportCsvBtn,#printBtn,#tabPayslip,#tabSchedule,#tabBreakdown')) button.disabled = amountIssue;
  if (amountIssue) {
    el('amountError').textContent = fieldError || (document.documentElement.lang.startsWith('pl') ? "Sprawdź kwotę. Cel jest poza zakresem do 500 000 zł brutto miesięcznie." : "Check the amount. Target unavailable within the PLN 500,000 monthly gross limit.");
    for (const item of document.querySelectorAll('#heroOutput,#mhValue,#mNet,#valNet,#grossMonthlyOut,#netMonthly')) item.textContent = '—';
    lastResult = null;
    return;
  }
  const rates = [state.ppkEmpBps / 100, state.ppkErBps / 100];
  for (const node of el('ppkToggle').querySelectorAll('[data-text]')) {
    let j = 0;
    node.textContent = t[node.dataset.text].replace(/\d+(?:[.,]\d+)?\s*%/g, () => rates[j++] + '%');
  }
  el('heroLabel').textContent = (isNettoMode ? t.heroLabelBrutto : t.heroLabelNetto) + (currentLang() === 'pl' ? ' · Styczeń' : ' · January');
  el('heroOutput').textContent = formatPln(isNettoMode ? m.brutto : m.netto);

  const ratioPct = m.brutto > 0 ? ((m.netto / m.brutto) * 100).toFixed(1) : '0.0';
  el('heroSub').textContent = isNettoMode
    ? t.heroSubNetto.replace('{netto}', formatPln(m.netto)).replace('{employer}', formatPln(m.employerTotal))
    : t.heroSubBrutto.replace('{brutto}', formatPln(m.brutto)).replace('{pct}', ratioPct);

  const pill = el('bracketPill');
  pill.classList.remove('is-32');
  if (m.bracket === 'pit0') {
    pill.textContent = t.pillPit0;
  } else if (m.bracket === '32' || m.bracket === '12/32') {
    pill.textContent = t.pill32;
    pill.classList.add('is-32');
  } else {
    pill.textContent = t.pill12;
  }

  // Proportion bar
  const denom = Math.max(1, m.brutto);
  const pNet = (m.netto / denom) * 100;
  const pZus = (m.zusTotal / denom) * 100;
  const pNfz = (m.nfz / denom) * 100;
  const pPit = (m.pitAdvance / denom) * 100;
  const pPpk = (m.ppkEmployee / denom) * 100;
  el('segNetto').style.width = `${pNet.toFixed(2)}%`;
  el('segZus').style.width = `${pZus.toFixed(2)}%`;
  el('segNfz').style.width = `${pNfz.toFixed(2)}%`;
  el('segPit').style.width = `${pPit.toFixed(2)}%`;
  el('segPpk').style.width = `${pPpk.toFixed(2)}%`;

  // 4 Chips
  el('chipZusVal').textContent = formatPln(m.zusTotal);
  el('chipNfzVal').textContent = formatPln(m.nfz);
  el('chipPitVal').textContent = formatPln(m.pitAdvance);
  const fourthLabel = el('chipFourthLabel');
  if (state.ppkEnabled) {
    fourthLabel.className = 'chip-dot dot-ppk';
    fourthLabel.textContent = t.chipPpk.replace('{pct}', (state.ppkEmpBps / 100).toFixed(2));
    el('chipFourthVal').textContent = formatPln(m.ppkEmployee);
  } else {
    fourthLabel.className = 'chip-dot dot-employer';
    fourthLabel.textContent = t.chipEmployer;
    el('chipFourthVal').textContent = formatPln(m.employerTotal);
  }

  // Milestones hint
  const hints = [];
  if (res.milestones.pit0ExhaustedMonth) {
    hints.push(t.milestonePit0.replace('{month}', res.milestones.pit0ExhaustedMonth));
  }
  if (res.milestones.bracket32Month) {
    hints.push(t.milestone32.replace('{month}', res.milestones.bracket32Month));
  }
  if (res.milestones.zusCapMonth) {
    hints.push(t.milestoneCap.replace('{month}', res.milestones.zusCapMonth));
  }
  const milestoneEl = el('milestoneHint');
  if (hints.length) {
    milestoneEl.textContent = hints.join(' · ');
    milestoneEl.classList.add('is-warn');
  } else {
    milestoneEl.textContent = t.milestoneNone;
    milestoneEl.classList.remove('is-warn');
  }

  renderPayslip(m, res.config, t);
  renderSchedule(res, t);
}

// Event bindings
el('dirBrutto').onclick = () => {
  state = { ...state, direction: 'brutto' };
  saveState();
  syncInputsFromState();
  render();
};
el('dirNetto').onclick = () => {
  state = { ...state, direction: 'netto' };
  saveState();
  syncInputsFromState();
  render();
};

el('amountInput').oninput = () => {
  const raw = Number(el('amountInput').value.replace(',', '.'));
  if (!Number.isFinite(raw)) return;
  state = { ...state, amountGrosze: clampGrosze(Math.round(raw * 100), 0) };
  saveState();
  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.preset) * 100 === state.amountGrosze));
  }
  render();
};

el('amountDown').onclick = () => {
  state = { ...state, amountGrosze: clampGrosze(state.amountGrosze - 50_000, 0) };
  saveState();
  syncInputsFromState();
  render();
};
el('amountUp').onclick = () => {
  state = { ...state, amountGrosze: clampGrosze(state.amountGrosze + 50_000, 0) };
  saveState();
  syncInputsFromState();
  render();
};

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.onclick = () => {
    const pln = Number(btn.dataset.preset);
    state = { ...state, amountGrosze: clampGrosze(pln * 100, 1_000_000) };
    saveState();
    syncInputsFromState();
    render();
  };
}

el('youngToggle').onclick = () => {
  state = { ...state, youngRelief: !state.youngRelief };
  saveState();
  syncInputsFromState();
  render();
};

el('ppkToggle').onclick = () => {
  state = { ...state, ppkEnabled: !state.ppkEnabled };
  saveState();
  syncInputsFromState();
  render();
};

el('kupSelect').onchange = () => {
  state = { ...state, kupCommuter: el('kupSelect').value === '300' };
  saveState();
  render();
};

el('pit2Select').onchange = () => {
  state = { ...state, pit2Mode: el('pit2Select').value };
  saveState();
  render();
};

el('yearSelect').onchange = () => {
  state = { ...state, year: el('yearSelect').value === '2025' ? 2025 : 2026 };
  saveState();
  render();
};

el('ppkEmpInput').oninput = () => {
  const pct = Number(el('ppkEmpInput').value);
  if (!Number.isFinite(pct)) return;
  state = normalizeConfig({ ...state, ppkEmpBps: Math.round(pct * 100) });
  saveState();
  render();
};

el('ppkErInput').oninput = () => {
  const pct = Number(el('ppkErInput').value);
  if (!Number.isFinite(pct)) return;
  state = normalizeConfig({ ...state, ppkErBps: Math.round(pct * 100) });
  saveState();
  render();
};

el('copySummary').onclick = async () => {
  if (!lastResult) return;
  const t = currentMessages();
  const m = lastResult.monthly;
  const summary = [
    `${t.appTitle} (${lastResult.config.year})`,
    `${t.rowBrutto}: ${formatPln(m.brutto)}`,
    `${t.rowZusSum}: ${formatPln(m.zusTotal)}`,
    `${t.rowNfz}: ${formatPln(m.nfz)}`,
    `${t.rowPitAdvance}: ${formatPln(m.pitAdvance)}`,
    lastResult.config.ppkEnabled ? `${t.rowPpkEmp}: ${formatPln(m.ppkEmployee)}` : null,
    `${t.rowNetto}: ${formatPln(m.netto)}`,
    `${t.rowErTotal}: ${formatPln(m.employerTotal)}`
  ].filter(Boolean).join('\n');

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(summary);
      showToast(t.copiedSummary);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = summary;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copiedSummary : t.shareFailed);
  } catch {
    showToast(t.shareFailed);
  }
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

el('exportCsvBtn').onclick = () => {
  if (!lastResult) return;
  const t = currentMessages();
  const csv = buildPayrollCsv(lastResult, [
    t.colMonth,
    `${t.colBrutto} (PLN)`,
    `${t.colZus} (PLN)`,
    `${t.colNfz} (PLN)`,
    `${t.colPit} (PLN)`,
    `${t.colPpk} (PLN)`,
    `${t.colNetto} (PLN)`,
    `${t.chipEmployer} (PLN)`
  ]);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `pl-uop-${lastResult.config.year}.csv`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.csvExported);
};

el('resetBtn').onclick = () => {
  const prev = { ...state };
  state = { ...DEFAULT_STATE };
  saveState();
  syncInputsFromState();
  render();
  showToast(currentMessages().resetDone, prev, 3500);
};

// Mobile main tabs
const workspace = document.querySelector('.workspace');
el('tabCalc').onclick = () => {
  workspace.dataset.activeTab = 'calc';
  el('tabCalc').setAttribute('aria-selected', 'true');
  el('tabSchedule').setAttribute('aria-selected', 'false');
};
el('tabSchedule').onclick = () => {
  workspace.dataset.activeTab = 'schedule';
  el('tabCalc').setAttribute('aria-selected', 'false');
  el('tabSchedule').setAttribute('aria-selected', 'true');
};

// Detail sub-tabs (Payslip vs 12-Month)
el('subTabPayslip').onclick = () => {
  el('subTabPayslip').setAttribute('aria-selected', 'true');
  el('subTabSchedule').setAttribute('aria-selected', 'false');
  el('payslipPane').classList.add('is-active');
  el('schedulePane').classList.remove('is-active');
};
el('subTabSchedule').onclick = () => {
  el('subTabPayslip').setAttribute('aria-selected', 'false');
  el('subTabSchedule').setAttribute('aria-selected', 'true');
  el('payslipPane').classList.remove('is-active');
  el('schedulePane').classList.add('is-active');
};

syncInputsFromState();
translate();
