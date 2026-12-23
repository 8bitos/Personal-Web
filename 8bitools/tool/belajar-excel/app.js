/* ==========================================================================
   ExcelLab — Interactive Application Logic & Live Simulators
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.EXCEL_LAB_DATA;

  /* ------------------------------------------------------------------------
     Global State
     ------------------------------------------------------------------------ */
  const state = {
    activeView: 'beranda',
    sep: ',', // ',' (US) or ';' (ID)
    demoMode: false,

    // Home Reference Demo & Cell Explorer
    refAbsolute: true,
    ceSelected: { r: 2, c: 1 }, // B3 (0-indexed: row 2 = Excel row 3, col 1 = B)
    ceShowRange: false,

    // Module 1: Basic Functions
    basicRows: clone(DATA.basicSheetRows),
    selectedBasicFn: 'SUM',
    basicHighlightedRange: null,

    // Module 2: VLOOKUP
    vCaseKey: 'exact',
    vRows: clone(DATA.vlookupCases.exact.rows),
    vLookup: DATA.vlookupCases.exact.defaultLookup,
    vColIndex: DATA.vlookupCases.exact.defaultColIndex,
    vApprox: DATA.vlookupCases.exact.defaultApprox,
    vUseIfError: false,
    vActiveArg: null,
    vAnimId: 0,

    // Module 3: HLOOKUP
    hCaseKey: 'exact',
    hCols: clone(DATA.hlookupCases.exact.cols),
    hLookup: DATA.hlookupCases.exact.defaultLookup,
    hRowIndex: DATA.hlookupCases.exact.defaultRowIndex,
    hApprox: DATA.hlookupCases.exact.defaultApprox,
    hUseIfError: false,
    hActiveArg: null,
    hAnimId: 0,

    // Module 4: Pivot Table
    pivotRaw: clone(DATA.pivotRawData),
    pivotCache: clone(DATA.pivotRawData),
    pivotDirty: false,
    pivotView: 'result', // 'result' | 'raw'
    pivotZones: {
      filters: [],
      columns: [],
      rows: ['Wilayah'],
      values: [
        { key: 'Pendapatan', agg: 'SUM' },
        { key: 'Profit', agg: 'SUM' }
      ]
    },
    pivotFilterValues: {}, // { fieldKey: 'ALL' | specificValue }
    slicers: {
      Wilayah: new Set(), // empty = all
      Channel: new Set()
    },

    // Module 5: Challenges & Quiz
    activeChallengeIdx: 0,
    solvedChallenges: new Set(),
    quizAnswers: {} // { qIdx: chosenIdx }
  };

  /* ------------------------------------------------------------------------
     Helper Utilities
     ------------------------------------------------------------------------ */
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function $(sel) {
    return document.querySelector(sel);
  }

  function $$(sel) {
    return Array.from(document.querySelectorAll(sel));
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applySep(template) {
    return template.replace(/\{SEP\}/g, state.sep);
  }

  function fmtRupiah(num) {
    const n = Number(num);
    if (Number.isNaN(n)) return String(num);
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function fmtNumber(num, maxDecimals = 2) {
    const n = Number(num);
    if (Number.isNaN(n)) return String(num);
    return n.toLocaleString('id-ID', { maximumFractionDigits: maxDecimals });
  }

  function fmtByType(val, fmt) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string' && val.startsWith('#')) return val;
    if (fmt === 'currency') return fmtRupiah(val);
    if (fmt === 'percent') return fmtNumber(val, 1) + '%';
    if (fmt === 'decimal') return Number(val).toFixed(1);
    if (fmt === 'number') return fmtNumber(val, 2);
    return String(val);
  }

  function colLetters(index) {
    return String.fromCharCode(65 + index);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /* ------------------------------------------------------------------------
     Navigation, Separator Toggle & Demo Mode
     ------------------------------------------------------------------------ */
  function switchView(target) {
    state.activeView = target;
    $$('.module-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'view-' + target);
    });
    $$('.nav-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === target);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initTopbar() {
    $$('.nav-pill').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.target));
    });
    $$('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => switchView(el.dataset.jump));
    });
    $('[data-nav="beranda"]').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('beranda');
    });

    // Global Separator Toggle (, vs ;)
    $$('.sep-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const oldSep = state.sep;
        state.sep = btn.dataset.sep;
        $$('.sep-btn').forEach((b) => b.classList.toggle('active', b.dataset.sep === state.sep));

        // Update hero preview
        $('#heroFormulaPreview').textContent = applySep('=VLOOKUP(F2{SEP} $A$2:$D$7{SEP} 4{SEP} FALSE)');

        // Update Basic Formula Input separator cleanly
        const basicInp = $('#basicFormulaInput');
        if (basicInp && basicInp.value) {
          basicInp.value = basicInp.value.split(oldSep).join(state.sep);
        }

        renderBasicFnCards();
        renderVlookupFormulaBar();
        renderHlookupFormulaBar();
        renderChallenge();
      });
    });

    // Demo / Projector Mode Toggle
    const demoBtn = $('#btnDemoMode');
    demoBtn.addEventListener('click', () => {
      state.demoMode = !state.demoMode;
      document.body.classList.toggle('demo-mode', state.demoMode);
      demoBtn.classList.toggle('active', state.demoMode);
      demoBtn.innerHTML = state.demoMode ? '<span>🖥️</span> Mode Demo: ON' : '<span>🖥️</span> Mode Demo';
    });
  }

  /* ------------------------------------------------------------------------
     MODULE 0A: Beranda — Interactive Cell & Range Coordinate Explorer
     ------------------------------------------------------------------------ */
  const CELL_EXPLORER_DATA = [
    ['Kode', 'Barang', 'Harga'],
    ['ATK-01', 'Buku Tulis', 'Rp 6.000'],
    ['ATK-02', 'Pulpen', 'Rp 3.500'],
    ['ATK-03', 'Penghapus', 'Rp 2.000']
  ];

  function renderCellExplorer() {
    const table = $('#cellExplorerTable');
    if (!table) return;

    const sel = state.ceSelected;
    const showRange = state.ceShowRange;
    const selColLetter = colLetters(sel.c);
    const selRowNum = sel.r + 1;
    const selAddress = `${selColLetter}${selRowNum}`;
    const selVal = CELL_EXPLORER_DATA[sel.r][sel.c];

    let html = '<thead><tr><th class="corner-head"></th>';
    for (let c = 0; c < 3; c++) {
      const hlCol = !showRange && sel.c === c;
      html += `<th class="col-head ${hlCol ? 'ce-axis-hl' : ''}">${colLetters(c)}</th>`;
    }
    html += '</tr></thead><tbody>';

    CELL_EXPLORER_DATA.forEach((row, rIdx) => {
      const excelRow = rIdx + 1;
      const hlRow = !showRange && sel.r === rIdx;
      html += `<tr><th class="row-head ${hlRow ? 'ce-axis-hl' : ''}">${excelRow}</th>`;
      row.forEach((val, cIdx) => {
        const cls = [];
        if (rIdx === 0) cls.push('cell-header');
        if (showRange && rIdx >= 1) cls.push('ce-in-range');
        if (!showRange && sel.r === rIdx && sel.c === cIdx) cls.push('ce-selected');
        html += `<td class="${cls.join(' ')}" data-cer="${rIdx}" data-cec="${cIdx}">${escHtml(val)}</td>`;
      });
      html += '</tr>';
    });

    html += '</tbody>';
    table.innerHTML = html;

    // Bind clicks on cells
    $$('#cellExplorerTable td').forEach((td) => {
      td.addEventListener('click', () => {
        state.ceShowRange = false;
        state.ceSelected = { r: Number(td.dataset.cer), c: Number(td.dataset.cec) };
        renderCellExplorer();
      });
    });

    // Update badge & readout
    const btnRange = $('#btnToggleRangeDemo');
    if (btnRange) {
      btnRange.className = showRange ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      btnRange.textContent = showRange ? '✓ Sedang Menyorot Range A2:C4' : '🟧 Sorot Contoh Range (A2:C4)';
    }

    if (showRange) {
      $('#ceActiveBadge').textContent = 'Range Aktif: A2:C4';
      $('#ceReadoutTitle').textContent = 'Range A2:C4 (9 Kotak Data Sekaligus)';
      $('#ceReadoutDesc').innerHTML =
        'Blok oranye ini dimulai dari pojok kiri atas <code>A2</code> sampai pojok kanan bawah <code>C4</code>. ' +
        'Tanda titik dua (<code>:</code>) artinya <strong>"sampai dengan"</strong>. Format seperti inilah yang nanti kita pakai sebagai <code>table_array</code> di VLOOKUP dan HLOOKUP!';
    } else {
      $('#ceActiveBadge').textContent = `Sel Aktif: ${selAddress}`;
      $('#ceReadoutTitle').textContent = `Sel ${selAddress} = "${selVal}"`;
      const rowRole = selRowNum === 1 ? ' (baris judul/header tabel)' : ' (baris isi data)';
      $('#ceReadoutDesc').innerHTML =
        `Kotak ini adalah pertemuan <strong>Kolom ${selColLetter}</strong> (berdiri tegak) dan <strong>Baris ${selRowNum}</strong>${rowRole}. ` +
        `Cara membacanya selalu <strong>Huruf Kolom dulu, baru Angka Baris</strong> → <code>${selAddress}</code>.`;
    }
  }

  function initCellExplorer() {
    const btn = $('#btnToggleRangeDemo');
    if (btn) {
      btn.addEventListener('click', () => {
        state.ceShowRange = !state.ceShowRange;
        renderCellExplorer();
      });
    }
    renderCellExplorer();
  }

  /* ------------------------------------------------------------------------
     MODULE 0B: Beranda — Interactive $ Absolute vs Relative Reference Demo
     ------------------------------------------------------------------------ */
  function renderRefDemo() {
    const items = [
      { name: 'Laptop Pro', price: 10000000 },
      { name: 'Monitor 24"', price: 2500000 },
      { name: 'Mouse Wireless', price: 300000 }
    ];
    const abs = state.refAbsolute;
    $('#refModeBadge').textContent = abs ? 'Mode: Absolut ($E$2)' : 'Mode: Relatif (Tanpa $)';

    $('#btnRefAbsolute').className = abs ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    $('#btnRefRelative').className = !abs ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';

    let html = `
      <thead>
        <tr>
          <th class="corner-head"></th>
          <th class="col-head">A</th>
          <th class="col-head">B</th>
          <th class="col-head">C (Rumus Ditarik)</th>
          <th class="col-head">D (Hasil PPN)</th>
          <th class="col-head">E (Tarif)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th class="row-head">1</th>
          <td class="cell-header">Produk</td>
          <td class="cell-header">Harga</td>
          <td class="cell-header">Rumus di Kolom C</td>
          <td class="cell-header">PPN (11%)</td>
          <td class="cell-header">Tarif PPN</td>
        </tr>
    `;

    items.forEach((item, idx) => {
      const r = idx + 2;
      const formula = abs ? `=B${r}*$E$2` : `=B${r}*E${r}`;
      const isBroken = !abs && r > 2;
      const ppnVal = isBroken ? 0 : item.price * 0.11;
      const eCellVal = r === 2 ? '11%' : '(kosong)';
      const eClass = r === 2
        ? 'hl-result center mono'
        : (!abs ? 'hl-error center' : 'center text-muted');

      html += `
        <tr>
          <th class="row-head">${r}</th>
          <td>${item.name}</td>
          <td class="num">${fmtRupiah(item.price)}</td>
          <td class="mono ${isBroken ? 'hl-error' : 'hl-key-band'}">${formula}</td>
          <td class="num ${isBroken ? 'hl-error' : 'hl-result'}">${isBroken ? 'Rp 0 (Salah!)' : fmtRupiah(ppnVal)}</td>
          <td class="${eClass}">${eCellVal}</td>
        </tr>
      `;
    });

    html += '</tbody>';
    $('#refDemoTable').innerHTML = html;

    const banner = $('#refDemoExplain');
    banner.classList.toggle('is-error', !abs);
    if (abs) {
      banner.innerHTML = `
        <div class="lbl">✅ Benar — Referensi Absolut ($E$2)</div>
        <div class="val" style="font-size:1.1rem;">Sel tarif PPN tetap terkunci di <code>$E$2</code></div>
        <p class="explain">
          Saat rumus ditarik dari C2 ke C4, <code>B2</code> bergerak turun menjadi <code>B3</code> dan <code>B4</code> (mengikuti tiap produk),
          sementara <code>$E$2</code> tetap diam di 11%. Di VLOOKUP &amp; HLOOKUP, selalu kunci area tabel seperti <code>$A$2:$D$7</code> dengan menekan tombol <strong>F4</strong>!
        </p>
      `;
    } else {
      banner.innerHTML = `
        <div class="lbl">❌ Terjadi Kesalahan — Referensi Relatif (E2)</div>
        <div class="val" style="font-size:1.1rem;">Alamat E2 ikut melorot ke E3 &amp; E4!</div>
        <p class="explain">
          Karena tidak ada tanda <code>$</code>, ketika rumus <code>=B2*E2</code> ditarik turun ke baris 3 dan 4,
          Excel otomatis menggesernya menjadi <code>E3</code> dan <code>E4</code> yang kosong (bernilai 0).
          Inilah alasan paling umum mengapa VLOOKUP mendadak memunculkan <code>#N/A</code> pada baris-baris bawah!
        </p>
      `;
    }
  }

  function initRefDemo() {
    $('#btnRefAbsolute').addEventListener('click', () => {
      state.refAbsolute = true;
      renderRefDemo();
    });
    $('#btnRefRelative').addEventListener('click', () => {
      state.refAbsolute = false;
      renderRefDemo();
    });
    renderRefDemo();
  }

  /* ------------------------------------------------------------------------
     MODULE 1: Fungsi Dasar & Live Spreadsheet Playground
     ------------------------------------------------------------------------ */
  function renderBasicFnCards() {
    const container = $('#basicFnCards');
    container.innerHTML = DATA.basicFunctions.map((fn) => `
      <div class="fn-card ${state.selectedBasicFn === fn.id ? 'selected' : ''}" data-fn-id="${fn.id}">
        <div class="fn-card-head">
          <span class="fn-name">${fn.name}</span>
          <span class="pill-tag pill-green">${fn.category}</span>
        </div>
        <div class="fn-syntax">${escHtml(applySep(fn.syntax))}</div>
        <p class="fn-desc">${fn.desc}</p>
        <p style="font-size:0.78rem; color:var(--excel-green-dark); font-weight:600;">💡 ${fn.benefit}</p>
      </div>
    `).join('');

    container.querySelectorAll('.fn-card').forEach((card) => {
      card.addEventListener('click', () => {
        const fn = DATA.basicFunctions.find((f) => f.id === card.dataset.fnId);
        if (!fn) return;
        state.selectedBasicFn = fn.id;
        $('#basicFormulaInput').value = applySep(fn.sampleFormula);
        renderBasicFnCards();
        evaluateBasicFormula(fn.explain);
      });
    });

    // Quick preset buttons above spreadsheet
    const presets = [
      { label: 'SUM Total', f: '=SUM(E2:E7)' },
      { label: 'AVG Unit', f: '=AVERAGE(C2:C7)' },
      { label: 'MAX Omzet', f: '=MAX(E2:E7)' },
      { label: 'IF Baris 2', f: '=IF(E2>=50000000{SEP} "Target Tercapai"{SEP} "Perlu Dorongan")' },
      { label: 'SUMIF Elektronik', f: '=SUMIF(B2:B7{SEP} "Elektronik"{SEP} E2:E7)' },
      { label: 'COUNTIF Elektronik', f: '=COUNTIF(B2:B7{SEP} "Elektronik")' }
    ];
    $('#basicPresetBtns').innerHTML = presets.map((p, i) => `
      <button class="btn btn-secondary btn-sm" data-bpreset="${i}">${p.label}</button>
    `).join('');
    $$('[data-bpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = presets[Number(btn.dataset.bpreset)];
        $('#basicFormulaInput').value = applySep(p.f);
        evaluateBasicFormula();
      });
    });
  }

  function renderBasicSheet() {
    const hl = state.basicHighlightedRange; // { cols: Set, rows: Set }
    let html = `
      <thead>
        <tr>
          <th class="corner-head"></th>
          <th class="col-head">A</th>
          <th class="col-head">B</th>
          <th class="col-head">C</th>
          <th class="col-head">D</th>
          <th class="col-head">E (=C*D)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th class="row-head">1</th>
          <td class="cell-header">Produk</td>
          <td class="cell-header">Kategori</td>
          <td class="cell-header">Unit Terjual ✎</td>
          <td class="cell-header">Harga Satuan (Rp) ✎</td>
          <td class="cell-header">Total Penjualan</td>
        </tr>
    `;

    state.basicRows.forEach((row, idx) => {
      const r = idx + 2;
      const total = row.unit * row.harga;
      const isHl = (col) => hl && hl.cols.has(col) && hl.rows.has(r);

      html += `
        <tr>
          <th class="row-head">${r}</th>
          <td class="${isHl('A') ? 'hl-key-band' : ''}">${escHtml(row.produk)}</td>
          <td class="${isHl('B') ? 'hl-key-band' : ''}">${escHtml(row.kategori)}</td>
          <td class="num editable ${isHl('C') ? 'hl-index-band' : ''}">
            <input type="number" min="0" value="${row.unit}" data-brow="${idx}" data-bfield="unit" aria-label="Unit baris ${r}" />
          </td>
          <td class="num editable ${isHl('D') ? 'hl-index-band' : ''}">
            <input type="number" min="0" step="50000" value="${row.harga}" data-brow="${idx}" data-bfield="harga" aria-label="Harga baris ${r}" />
          </td>
          <td class="num ${isHl('E') ? 'hl-result' : ''}"><strong>${fmtRupiah(total)}</strong></td>
        </tr>
      `;
    });

    html += '</tbody>';
    $('#basicSheetTable').innerHTML = html;

    // Bind inline edits
    $$('#basicSheetTable input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.brow);
        const field = inp.dataset.bfield;
        const val = Math.max(0, Number(inp.value) || 0);
        state.basicRows[idx][field] = val;
        // Update Total cell in same row without losing input focus
        const rowObj = state.basicRows[idx];
        const tr = inp.closest('tr');
        if (tr) {
          tr.children[5].innerHTML = `<strong>${fmtRupiah(rowObj.unit * rowObj.harga)}</strong>`;
        }
        renderBasicLiveStats();
        evaluateBasicFormula(null, true);
      });
    });

    renderBasicLiveStats();
  }

  function renderBasicLiveStats() {
    const totals = state.basicRows.map((r) => r.unit * r.harga);
    const sumTotal = totals.reduce((a, b) => a + b, 0);
    const avgUnit = state.basicRows.reduce((a, b) => a + b.unit, 0) / state.basicRows.length;
    const maxTotal = Math.max(...totals);
    const countElec = state.basicRows.filter((r) => r.kategori === 'Elektronik').length;

    $('#basicLiveStats').innerHTML = `
      <div><span class="text-muted">SUM(E2:E7)</span><div class="mono" style="font-weight:800; color:var(--excel-green-dark);">${fmtRupiah(sumTotal)}</div></div>
      <div><span class="text-muted">AVERAGE(C2:C7)</span><div class="mono" style="font-weight:800;">${fmtNumber(avgUnit, 1)} unit</div></div>
      <div><span class="text-muted">MAX(E2:E7)</span><div class="mono" style="font-weight:800;">${fmtRupiah(maxTotal)}</div></div>
      <div><span class="text-muted">COUNTIF Elektronik</span><div class="mono" style="font-weight:800;">${countElec} produk</div></div>
    `;
  }

  function getBasicCellValue(cellRef) {
    const m = /^([A-E])(\d+)$/i.exec(cellRef.trim());
    if (!m) return null;
    const col = m[1].toUpperCase();
    const rowNum = Number(m[2]);
    const idx = rowNum - 2;
    if (idx < 0 || idx >= state.basicRows.length) return null;
    const r = state.basicRows[idx];
    if (col === 'A') return r.produk;
    if (col === 'B') return r.kategori;
    if (col === 'C') return r.unit;
    if (col === 'D') return r.harga;
    if (col === 'E') return r.unit * r.harga;
    return null;
  }

  function getBasicRange(rangeStr) {
    const m = /^([A-E])(\d+):([A-E])(\d+)$/i.exec(rangeStr.trim());
    if (!m) return null;
    const c1 = m[1].toUpperCase();
    const r1 = Number(m[2]);
    const c2 = m[3].toUpperCase();
    const r2 = Number(m[4]);
    const values = [];
    const cols = new Set();
    const rows = new Set();
    for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) {
      const col = String.fromCharCode(c);
      cols.add(col);
      for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
        rows.add(r);
        const v = getBasicCellValue(col + r);
        if (v !== null) values.push(v);
      }
    }
    return { values, cols, rows };
  }

  function splitFormulaArgs(argStr) {
    // Splits by comma or semicolon outside of quotes
    const parts = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < argStr.length; i++) {
      const ch = argStr[i];
      if (ch === '"') inQuotes = !inQuotes;
      if (!inQuotes && (ch === ',' || ch === ';')) {
        parts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim().length > 0) parts.push(cur.trim());
    return parts;
  }

  function unquote(s) {
    return s.replace(/^["']|["']$/g, '');
  }

  function evaluateBasicFormula(customExplain = null, skipTableRerender = false) {
    const raw = ($('#basicFormulaInput').value || '').trim();
    const banner = $('#basicEvalBanner');
    const valEl = $('#basicEvalValue');
    const expEl = $('#basicEvalExplain');

    if (!raw.startsWith('=')) {
      banner.classList.add('is-error');
      valEl.textContent = '#SYNTAX!';
      expEl.textContent = 'Rumus Excel wajib diawali tanda sama dengan (=). Contoh: =SUM(E2:E7)';
      return;
    }

    const expr = raw.slice(1).trim();
    const fnMatch = /^([A-Z]+)\((.*)\)$/i.exec(expr);
    let result = null;
    let display = '';
    let explain = customExplain || '';
    let isErr = false;
    let hl = { cols: new Set(), rows: new Set() };

    if (fnMatch) {
      const fnName = fnMatch[1].toUpperCase();
      const args = splitFormulaArgs(fnMatch[2]);

      if (['SUM', 'AVERAGE', 'MAX', 'MIN', 'COUNT'].includes(fnName)) {
        const rg = getBasicRange(args[0] || '');
        if (!rg || rg.values.length === 0) {
          isErr = true;
          display = '#REF!';
          explain = 'Rentang sel tidak valid. Gunakan rentang antara baris 2 sampai 7, misalnya C2:C7 atau E2:E7.';
        } else {
          const nums = rg.values.filter((v) => typeof v === 'number');
          hl = { cols: rg.cols, rows: rg.rows };
          const isMoney = rg.cols.has('D') || rg.cols.has('E');
          if (fnName === 'SUM') {
            result = nums.reduce((a, b) => a + b, 0);
            display = isMoney ? fmtRupiah(result) : fmtNumber(result);
            explain = explain || `Menjumlahkan ${nums.length} sel pada rentang ${args[0].toUpperCase()}.`;
          } else if (fnName === 'AVERAGE') {
            result = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
            display = isMoney ? fmtRupiah(result) : fmtNumber(result, 2);
            explain = explain || `Menghitung rata-rata dari ${nums.length} sel pada ${args[0].toUpperCase()}.`;
          } else if (fnName === 'MAX') {
            result = Math.max(...nums);
            display = isMoney ? fmtRupiah(result) : fmtNumber(result);
            explain = explain || `Nilai terbesar yang ditemukan pada rentang ${args[0].toUpperCase()}.`;
          } else if (fnName === 'MIN') {
            result = Math.min(...nums);
            display = isMoney ? fmtRupiah(result) : fmtNumber(result);
            explain = explain || `Nilai terkecil yang ditemukan pada rentang ${args[0].toUpperCase()}.`;
          } else if (fnName === 'COUNT') {
            result = nums.length;
            display = fmtNumber(result) + ' sel angka';
            explain = explain || `Menghitung jumlah sel berisi angka pada ${args[0].toUpperCase()}.`;
          }
        }
      } else if (fnName === 'COUNTIF') {
        const rg = getBasicRange(args[0] || '');
        const crit = unquote(args[1] || '');
        if (!rg || !args[1]) {
          isErr = true;
          display = '#VALUE!';
          explain = `Gunakan 2 argumen: =COUNTIF(B2:B7${state.sep} "Elektronik")`;
        } else {
          hl = { cols: rg.cols, rows: rg.rows };
          const count = rg.values.filter((v) => matchesCriterion(v, crit)).length;
          display = `${count} baris`;
          explain = explain || `Ditemukan ${count} sel pada ${args[0].toUpperCase()} yang memenuhi kriteria "${crit}".`;
        }
      } else if (fnName === 'SUMIF') {
        const critRg = getBasicRange(args[0] || '');
        const crit = unquote(args[1] || '');
        const sumRg = getBasicRange(args[2] || args[0] || '');
        if (!critRg || !sumRg || !args[1]) {
          isErr = true;
          display = '#VALUE!';
          explain = `Gunakan format: =SUMIF(B2:B7${state.sep} "Elektronik"${state.sep} E2:E7)`;
        } else {
          hl = {
            cols: new Set([...critRg.cols, ...sumRg.cols]),
            rows: new Set([...critRg.rows, ...sumRg.rows])
          };
          let total = 0;
          let matched = 0;
          for (let i = 0; i < critRg.values.length; i++) {
            if (matchesCriterion(critRg.values[i], crit) && typeof sumRg.values[i] === 'number') {
              total += sumRg.values[i];
              matched++;
            }
          }
          const isMoney = sumRg.cols.has('D') || sumRg.cols.has('E');
          display = isMoney ? fmtRupiah(total) : fmtNumber(total);
          explain = explain || `Menjumlahkan ${matched} baris yang cocok dengan "${crit}" pada ${args[0].toUpperCase()}.`;
        }
      } else if (fnName === 'IF') {
        if (args.length < 3) {
          isErr = true;
          display = '#VALUE!';
          explain = `Fungsi IF membutuhkan 3 argumen: =IF(kondisi${state.sep} nilai_jika_benar${state.sep} nilai_jika_salah)`;
        } else {
          const condMatch = /^([A-E]\d+)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/i.exec(args[0]);
          if (!condMatch) {
            isErr = true;
            display = '#NAME?';
            explain = 'Format kondisi tidak dikenali. Contoh: E2>=50000000 atau B2="Elektronik".';
          } else {
            const cellVal = getBasicCellValue(condMatch[1]);
            const op = condMatch[2];
            const rhsRaw = unquote(condMatch[3].trim());
            const rhs = isNaN(Number(rhsRaw)) ? rhsRaw : Number(rhsRaw);
            const cellM = /^([A-E])(\d+)$/i.exec(condMatch[1]);
            if (cellM) {
              hl.cols.add(cellM[1].toUpperCase());
              hl.rows.add(Number(cellM[2]));
            }
            let passed = false;
            if (op === '>=') passed = Number(cellVal) >= Number(rhs);
            else if (op === '<=') passed = Number(cellVal) <= Number(rhs);
            else if (op === '>') passed = Number(cellVal) > Number(rhs);
            else if (op === '<') passed = Number(cellVal) < Number(rhs);
            else if (op === '=') passed = String(cellVal).toLowerCase() === String(rhs).toLowerCase();
            else if (op === '<>' || op === '!=') passed = String(cellVal).toLowerCase() !== String(rhs).toLowerCase();

            display = unquote(passed ? args[1] : args[2]);
            explain = explain || `Nilai ${condMatch[1].toUpperCase()} adalah ${typeof cellVal === 'number' ? fmtNumber(cellVal) : cellVal}. Kondisi (${args[0]}) bernilai ${passed ? 'BENAR (TRUE)' : 'SALAH (FALSE)'}, maka dipilih "${display}".`;
          }
        }
      } else {
        isErr = true;
        display = '#NAME?';
        explain = `Fungsi "${fnName}" belum tersedia di playground dasar ini. Coba SUM, AVERAGE, MAX, MIN, COUNT, IF, SUMIF, atau COUNTIF.`;
      }
    } else {
      // Allow simple cell reference or addition like =E2+E3
      const simpleCell = getBasicCellValue(expr);
      if (simpleCell !== null) {
        display = typeof simpleCell === 'number' ? fmtNumber(simpleCell) : simpleCell;
        explain = `Mengambil langsung isi dari sel ${expr.toUpperCase()}.`;
      } else {
        isErr = true;
        display = '#SYNTAX!';
        explain = 'Coba rumus seperti =SUM(E2:E7), =AVERAGE(C2:C7), atau klik tombol preset di atas.';
      }
    }

    banner.classList.toggle('is-error', isErr);
    valEl.textContent = display;
    expEl.textContent = explain;
    state.basicHighlightedRange = isErr ? null : hl;
    if (!skipTableRerender) renderBasicSheet();
  }

  function matchesCriterion(val, crit) {
    const m = /^(>=|<=|<>|>|<)\s*(-?\d+(?:\.\d+)?)$/.exec(crit.trim());
    if (m) {
      const n = Number(val);
      const target = Number(m[2]);
      if (Number.isNaN(n)) return false;
      if (m[1] === '>=') return n >= target;
      if (m[1] === '<=') return n <= target;
      if (m[1] === '>') return n > target;
      if (m[1] === '<') return n < target;
      if (m[1] === '<>') return n !== target;
    }
    return String(val).trim().toLowerCase() === String(crit).trim().toLowerCase();
  }

  function initBasicModule() {
    renderBasicFnCards();
    renderBasicSheet();
    evaluateBasicFormula(DATA.basicFunctions[0].explain);

    $('#btnEvalBasicFormula').addEventListener('click', () => evaluateBasicFormula());
    $('#basicFormulaInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') evaluateBasicFormula();
    });
    $('#btnResetBasicSheet').addEventListener('click', () => {
      state.basicRows = clone(DATA.basicSheetRows);
      renderBasicSheet();
      evaluateBasicFormula();
    });
  }

  /* ------------------------------------------------------------------------
     MODULE 2: VLOOKUP Interactive Simulator & Step-by-Step Animation
     ------------------------------------------------------------------------ */
  function getVCase() {
    return DATA.vlookupCases[state.vCaseKey];
  }

  function computeVlookup() {
    const cfg = getVCase();
    const colIdx = Number(state.vColIndex);
    const rawKey = String(state.vLookup).trim();
    const approx = state.vApprox;

    if (colIdx < 1) {
      return { error: '#VALUE!', rowIdx: -1, value: '#VALUE!', reason: 'col_index_num tidak boleh kurang dari 1.' };
    }
    if (colIdx > cfg.headers.length) {
      return {
        error: '#REF!',
        rowIdx: -1,
        value: '#REF!',
        reason: `col_index_num (${colIdx}) melebihi jumlah kolom di table_array (${cfg.headers.length} kolom).`
      };
    }

    let matchedIdx = -1;

    if (!approx) {
      // Exact match (FALSE)
      for (let i = 0; i < state.vRows.length; i++) {
        const cellKey = String(state.vRows[i][0]).trim();
        if (cellKey.toLowerCase() === rawKey.toLowerCase()) {
          matchedIdx = i;
          break;
        }
      }
      if (matchedIdx === -1) {
        return {
          error: '#N/A',
          rowIdx: -1,
          value: '#N/A',
          reason: `Nilai "${rawKey}" tidak ditemukan persis di kolom pertama (${cfg.headers[0]}). Cek ejaan atau aktifkan IFERROR.`
        };
      }
    } else {
      // Approximate match (TRUE) — numeric largest <= target
      const numTarget = Number(rawKey);
      if (rawKey === '' || Number.isNaN(numTarget)) {
        // Fallback alphabetical <=
        for (let i = 0; i < state.vRows.length; i++) {
          if (String(state.vRows[i][0]).toLowerCase() <= rawKey.toLowerCase()) {
            matchedIdx = i;
          }
        }
      } else {
        for (let i = 0; i < state.vRows.length; i++) {
          const v = Number(state.vRows[i][0]);
          if (!Number.isNaN(v) && v <= numTarget) {
            matchedIdx = i;
          }
        }
      }
      if (matchedIdx === -1) {
        return {
          error: '#N/A',
          rowIdx: -1,
          value: '#N/A',
          reason: `Nilai ${rawKey} lebih kecil daripada batas minimum baris pertama (${state.vRows[0][0]}).`
        };
      }
    }

    const rawVal = state.vRows[matchedIdx][colIdx - 1];
    const fmt = cfg.colFormats[colIdx - 1] || 'text';
    const formatted = fmtByType(rawVal, fmt);

    const modeDesc = approx
      ? `Mode TRUE (Approximate): ${rawKey} jatuh pada rentang ≥ ${state.vRows[matchedIdx][0]} (Baris Excel ${matchedIdx + 2}).`
      : `Mode FALSE (Exact): "${rawKey}" cocok persis di sel A${matchedIdx + 2}.`;

    return {
      error: null,
      rowIdx: matchedIdx,
      colIdx: colIdx - 1,
      rawVal,
      value: formatted,
      reason: `${modeDesc} Lalu bergerak ke kolom ke-${colIdx} (${cfg.headers[colIdx - 1]}) dan mengambil hasil: ${formatted}.`
    };
  }

  function renderVlookupFormulaBar() {
    const cfg = getVCase();
    const s = state.sep;
    const modeText = state.vApprox ? 'TRUE' : 'FALSE';
    const core =
      `<span class="tok-fn">VLOOKUP</span>(` +
      `<span class="formula-token tok-1 ${state.vActiveArg === 1 ? 'active' : ''}" data-varg="1">F3</span>${s} ` +
      `<span class="formula-token tok-2 ${state.vActiveArg === 2 ? 'active' : ''}" data-varg="2">${cfg.tableRange}</span>${s} ` +
      `<span class="formula-token tok-3 ${state.vActiveArg === 3 ? 'active' : ''}" data-varg="3">${state.vColIndex}</span>${s} ` +
      `<span class="formula-token tok-4 ${state.vActiveArg === 4 ? 'active' : ''}" data-varg="4">${modeText}</span>)`;

    const full = state.vUseIfError
      ? `=<span class="tok-fn">IFERROR</span>(${core}${s} "Data Tidak Ada")`
      : `=${core}`;

    $('#vlookupFormulaBar').innerHTML = full;

    $$('#vlookupFormulaBar [data-varg]').forEach((tok) => {
      tok.addEventListener('click', () => {
        const arg = Number(tok.dataset.varg);
        state.vActiveArg = state.vActiveArg === arg ? null : arg;
        syncVlookupAnatomyUI();
        renderVlookupTable();
      });
    });
  }

  function syncVlookupAnatomyUI() {
    $$('#vlookupAnatomy .anatomy-card').forEach((card) => {
      card.classList.toggle('active', Number(card.dataset.arg) === state.vActiveArg);
    });
    renderVlookupFormulaBar();
  }

  function renderVlookupControls() {
    const cfg = getVCase();
    $('#vKeyLabel').textContent = cfg.keyLabel;
    $('#vSheetTitle').textContent = cfg.title;
    $('#vLookupInput').value = state.vLookup;

    // Quick lookup pills
    $('#vQuickPills').innerHTML = cfg.quickLookups.map((item) => {
      const isErrDemo = item === 'PRD-999';
      return `<button class="btn btn-secondary btn-sm" style="padding:4px 9px; font-size:0.75rem; ${isErrDemo ? 'border-color:#fca5a5; color:#dc2626;' : ''}" data-vquick="${escHtml(item)}">${escHtml(item)}${isErrDemo ? ' (#N/A)' : ''}</button>`;
    }).join('');

    $$('[data-vquick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cancelVAnim();
        state.vLookup = btn.dataset.vquick;
        $('#vLookupInput').value = state.vLookup;
        renderVlookupAll();
      });
    });

    // Col index dropdown (include an out-of-bounds option to demo #REF!)
    let optHtml = '';
    cfg.headers.forEach((h, i) => {
      const idx = i + 1;
      optHtml += `<option value="${idx}" ${Number(state.vColIndex) === idx ? 'selected' : ''}>Kolom ${idx} — ${escHtml(h)}</option>`;
    });
    const badIdx = cfg.headers.length + 1;
    optHtml += `<option value="${badIdx}" ${Number(state.vColIndex) === badIdx ? 'selected' : ''}>Kolom ${badIdx} — (Demo Error #REF!)</option>`;
    $('#vColIndex').innerHTML = optHtml;

    $('#vModeFalse').classList.toggle('active', !state.vApprox);
    $('#vModeTrue').classList.toggle('active', state.vApprox);
    $('#vUseIfError').checked = state.vUseIfError;
  }

  function renderVlookupTable(animState = null) {
    const cfg = getVCase();
    const res = computeVlookup();
    const colIdxZero = Number(state.vColIndex) - 1;

    let html = '<thead><tr><th class="corner-head"></th>';
    cfg.headers.forEach((_, i) => {
      const colLabel = `${colLetters(i)} (Kol ${i + 1})`;
      html += `<th class="col-head">${colLabel}</th>`;
    });
    html += '</tr></thead><tbody><tr><th class="row-head">1</th>';
    cfg.headers.forEach((h) => {
      html += `<td class="cell-header">${escHtml(h)}</td>`;
    });
    html += '</tr>';

    state.vRows.forEach((row, rIdx) => {
      const excelRow = rIdx + 2;
      html += `<tr><th class="row-head">${excelRow}</th>`;
      row.forEach((val, cIdx) => {
        const fmt = cfg.colFormats[cIdx] || 'text';
        const isNum = fmt === 'currency' || fmt === 'number' || fmt === 'decimal';
        const classes = ['editable'];
        if (isNum) classes.push('num');

        if (animState) {
          if (animState.scanRow === rIdx && cIdx === 0) classes.push('hl-scan');
          if (animState.matchedRow === rIdx && cIdx === 0) classes.push('hl-match');
          if (animState.pathRow === rIdx && cIdx > 0 && cIdx < animState.pathCol) classes.push('hl-path');
          if (animState.resultRow === rIdx && animState.resultCol === cIdx) classes.push('hl-result');
        } else {
          // Static highlight based on anatomy selection OR live match
          if (state.vActiveArg === 2) classes.push('hl-table-array');
          if (state.vActiveArg === 1 && cIdx === 0) classes.push('hl-key-band');
          if (state.vActiveArg === 3 && cIdx === colIdxZero) classes.push('hl-index-band');

          if (!res.error) {
            if (rIdx === res.rowIdx && cIdx === 0) classes.push('hl-match');
            if (rIdx === res.rowIdx && cIdx > 0 && cIdx < res.colIdx) classes.push('hl-path');
            if (rIdx === res.rowIdx && cIdx === res.colIdx) classes.push('hl-result');
          }
        }

        const displayInputVal = fmt === 'decimal' ? Number(val).toFixed(1) : val;
        html += `
          <td class="${classes.join(' ')}">
            <input type="text" value="${escHtml(displayInputVal)}" data-vrow="${rIdx}" data-vcol="${cIdx}" title="Klik untuk ubah nilai sel ${colLetters(cIdx)}${excelRow}" />
          </td>
        `;
      });
      html += '</tr>';
    });

    html += '</tbody>';
    $('#vlookupTable').innerHTML = html;

    // Bind editable cells
    $$('#vlookupTable input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const r = Number(inp.dataset.vrow);
        const c = Number(inp.dataset.vcol);
        const fmt = cfg.colFormats[c];
        const raw = inp.value.trim();
        if (fmt === 'currency' || fmt === 'number' || fmt === 'decimal') {
          const parsed = Number(raw.replace(/[^\d.-]/g, ''));
          state.vRows[r][c] = Number.isNaN(parsed) ? 0 : parsed;
        } else {
          state.vRows[r][c] = raw;
        }
        renderVlookupAll();
      });
    });

    // Render output mini-table & result banner
    renderVlookupOutput(res);
  }

  function renderVlookupOutput(res) {
    const cfg = getVCase();
    const isErr = Boolean(res.error) && !state.vUseIfError;
    const rescued = Boolean(res.error) && state.vUseIfError;
    const finalVal = rescued ? 'Data Tidak Ada' : res.value;
    const targetHeader = cfg.headers[Number(state.vColIndex) - 1] || 'Kolom Tidak Valid';

    $('#vlookupOutputMini').innerHTML = `
      <thead>
        <tr><th class="corner-head"></th><th class="col-head">F (Input Kunci)</th><th class="col-head">G (Hasil Rumus)</th></tr>
      </thead>
      <tbody>
        <tr><th class="row-head">2</th><td class="cell-header">${escHtml(cfg.headers[0])}</td><td class="cell-header">${escHtml(targetHeader)}</td></tr>
        <tr>
          <th class="row-head">3</th>
          <td class="hl-match mono">${escHtml(state.vLookup)}</td>
          <td class="${isErr ? 'hl-error' : 'hl-result'} mono">${escHtml(finalVal)}</td>
        </tr>
      </tbody>
    `;

    const banner = $('#vResultBanner');
    banner.classList.toggle('is-error', isErr);
    $('#vResultVal').textContent = finalVal;
    $('#vResultExplain').textContent = rescued
      ? `Rumus VLOOKUP asli menghasilkan ${res.error} (${res.reason}), tetapi IFERROR menangkapnya dan menampilkan pesan rapi: "Data Tidak Ada".`
      : res.reason;
  }

  function cancelVAnim() {
    state.vAnimId++;
  }

  async function animateVlookup() {
    const myId = ++state.vAnimId;
    const cfg = getVCase();
    const res = computeVlookup();
    const logBody = $('#vStepLogBody');
    const colIdx = Number(state.vColIndex);

    if (colIdx < 1 || colIdx > cfg.headers.length) {
      logBody.innerHTML = `⛔ Langkah 1: Excel memeriksa <strong>col_index_num = ${colIdx}</strong>.<br>❌ Gagal! Tabel hanya punya ${cfg.headers.length} kolom → menghasilkan <strong>${res.error}</strong>.`;
      renderVlookupTable();
      return;
    }

    logBody.innerHTML = `🔍 Mulai memindai <strong>Kolom 1 (${cfg.headers[0]})</strong> dari atas ke bawah untuk kunci <strong>"${escHtml(state.vLookup)}"</strong>...`;

    const stopRow = res.rowIdx >= 0 ? res.rowIdx : state.vRows.length - 1;
    for (let r = 0; r <= stopRow; r++) {
      if (state.vAnimId !== myId) return;
      renderVlookupTable({ scanRow: r, matchedRow: -1, pathRow: -1, pathCol: -1, resultRow: -1, resultCol: -1 });
      const curKey = state.vRows[r][0];
      logBody.innerHTML = `⬇ Memeriksa sel <strong>A${r + 2}</strong> = "${escHtml(curKey)}" ... ${r === res.rowIdx ? '<strong>COCOK! ✓</strong>' : 'lanjut ke bawah...'}`;
      await sleep(340);
    }

    if (state.vAnimId !== myId) return;

    if (res.rowIdx === -1) {
      renderVlookupTable();
      logBody.innerHTML = `❌ Selesai memindai sampai baris terakhir. Kunci "${escHtml(state.vLookup)}" tidak ditemukan → <strong>${state.vUseIfError ? 'IFERROR → "Data Tidak Ada"' : '#N/A'}</strong>.`;
      return;
    }

    // Lock match on column 0
    renderVlookupTable({ scanRow: -1, matchedRow: res.rowIdx, pathRow: res.rowIdx, pathCol: 1, resultRow: -1, resultCol: -1 });
    logBody.innerHTML = `✅ Kunci ditemukan di baris Excel <strong>${res.rowIdx + 2}</strong>! Sekarang bergerak ke kanan menuju <strong>Kolom ke-${colIdx}</strong>...`;
    await sleep(420);

    // Glide horizontally right to colIdx
    for (let c = 1; c < colIdx; c++) {
      if (state.vAnimId !== myId) return;
      renderVlookupTable({ scanRow: -1, matchedRow: res.rowIdx, pathRow: res.rowIdx, pathCol: c + 1, resultRow: -1, resultCol: -1 });
      await sleep(240);
    }

    if (state.vAnimId !== myId) return;
    renderVlookupTable({ scanRow: -1, matchedRow: res.rowIdx, pathRow: res.rowIdx, pathCol: colIdx - 1, resultRow: res.rowIdx, resultCol: colIdx - 1 });
    logBody.innerHTML = `🎯 Selesai! Nilai diambil dari sel <strong>${colLetters(colIdx - 1)}${res.rowIdx + 2}</strong> → <strong>${escHtml(res.value)}</strong>.`;
  }

  function renderVlookupAll() {
    renderVlookupFormulaBar();
    renderVlookupTable();
  }

  function loadVlookupCase(caseKey) {
    cancelVAnim();
    state.vCaseKey = caseKey;
    const cfg = getVCase();
    state.vRows = clone(cfg.rows);
    state.vLookup = cfg.defaultLookup;
    state.vColIndex = cfg.defaultColIndex;
    state.vApprox = cfg.defaultApprox;
    state.vUseIfError = false;
    state.vActiveArg = null;

    $$('[data-vcase]').forEach((b) => b.classList.toggle('active', b.dataset.vcase === caseKey));
    renderVlookupControls();
    syncVlookupAnatomyUI();
    renderVlookupAll();
    $('#vStepLogBody').textContent = 'Klik tombol "Demo Animasi Pencarian" untuk melihat langkah kerja VLOOKUP secara visual.';
  }

  function initVlookupModule() {
    $$('[data-vcase]').forEach((btn) => {
      btn.addEventListener('click', () => loadVlookupCase(btn.dataset.vcase));
    });

    $$('#vlookupAnatomy .anatomy-card').forEach((card) => {
      card.addEventListener('click', () => {
        const arg = Number(card.dataset.arg);
        state.vActiveArg = state.vActiveArg === arg ? null : arg;
        syncVlookupAnatomyUI();
        renderVlookupTable();
      });
    });

    $('#vLookupInput').addEventListener('input', (e) => {
      cancelVAnim();
      state.vLookup = e.target.value;
      renderVlookupAll();
    });

    $('#vColIndex').addEventListener('change', (e) => {
      cancelVAnim();
      state.vColIndex = Number(e.target.value);
      renderVlookupAll();
    });

    $('#vModeFalse').addEventListener('click', () => {
      cancelVAnim();
      state.vApprox = false;
      $('#vModeFalse').classList.add('active');
      $('#vModeTrue').classList.remove('active');
      renderVlookupAll();
    });

    $('#vModeTrue').addEventListener('click', () => {
      cancelVAnim();
      state.vApprox = true;
      $('#vModeTrue').classList.add('active');
      $('#vModeFalse').classList.remove('active');
      renderVlookupAll();
    });

    $('#vUseIfError').addEventListener('change', (e) => {
      state.vUseIfError = e.target.checked;
      renderVlookupAll();
    });

    $('#btnAnimateVlookup').addEventListener('click', animateVlookup);
    $('#btnResetVlookup').addEventListener('click', () => loadVlookupCase(state.vCaseKey));

    loadVlookupCase('exact');
  }

  /* ------------------------------------------------------------------------
     MODULE 3: HLOOKUP Interactive Simulator & Horizontal Animation
     ------------------------------------------------------------------------ */
  function getHCase() {
    return DATA.hlookupCases[state.hCaseKey];
  }

  function computeHlookup() {
    const cfg = getHCase();
    const rowIdx = Number(state.hRowIndex);
    const rawKey = String(state.hLookup).trim();
    const approx = state.hApprox;

    if (rowIdx < 1) {
      return { error: '#VALUE!', colIdx: -1, value: '#VALUE!', reason: 'row_index_num tidak boleh kurang dari 1.' };
    }
    if (rowIdx > cfg.rowLabels.length) {
      return {
        error: '#REF!',
        colIdx: -1,
        value: '#REF!',
        reason: `row_index_num (${rowIdx}) melebihi jumlah baris di table_array (${cfg.rowLabels.length} baris).`
      };
    }

    let matchedCol = -1;

    if (!approx) {
      for (let c = 0; c < state.hCols.length; c++) {
        const keyVal = String(state.hCols[c][0]).trim();
        if (keyVal.toLowerCase() === rawKey.toLowerCase()) {
          matchedCol = c;
          break;
        }
      }
      if (matchedCol === -1) {
        return {
          error: '#N/A',
          colIdx: -1,
          value: '#N/A',
          reason: `Nilai "${rawKey}" tidak ditemukan pada Baris 1 tabel horizontal. Aktifkan IFERROR untuk pesan yang lebih ramah.`
        };
      }
    } else {
      const numTarget = Number(rawKey);
      if (rawKey === '' || Number.isNaN(numTarget)) {
        for (let c = 0; c < state.hCols.length; c++) {
          if (String(state.hCols[c][0]).toLowerCase() <= rawKey.toLowerCase()) matchedCol = c;
        }
      } else {
        for (let c = 0; c < state.hCols.length; c++) {
          const v = Number(state.hCols[c][0]);
          if (!Number.isNaN(v) && v <= numTarget) matchedCol = c;
        }
      }
      if (matchedCol === -1) {
        return {
          error: '#N/A',
          colIdx: -1,
          value: '#N/A',
          reason: `Nilai ${rawKey} lebih kecil daripada batas paling kiri (${state.hCols[0][0]}).`
        };
      }
    }

    const rawVal = state.hCols[matchedCol][rowIdx - 1];
    const fmt = cfg.rowFormats[rowIdx - 1] || 'text';
    const formatted = fmtByType(rawVal, fmt);
    const excelCol = colLetters(matchedCol + 1); // B=1, C=2...

    const modeDesc = approx
      ? `Mode TRUE (Approximate): ${rawKey} masuk kategori ≥ ${state.hCols[matchedCol][0]} di kolom ${excelCol}.`
      : `Mode FALSE (Exact): "${rawKey}" cocok persis di sel ${excelCol}1.`;

    return {
      error: null,
      colIdx: matchedCol,
      rowIdx: rowIdx - 1,
      rawVal,
      value: formatted,
      reason: `${modeDesc} Lalu turun ke Baris ke-${rowIdx} (${cfg.rowLabels[rowIdx - 1]}) dan mengambil hasil: ${formatted}.`
    };
  }

  function renderHlookupFormulaBar() {
    const cfg = getHCase();
    const s = state.sep;
    const modeText = state.hApprox ? 'TRUE' : 'FALSE';
    const core =
      `<span class="tok-fn">HLOOKUP</span>(` +
      `<span class="formula-token tok-1 ${state.hActiveArg === 1 ? 'active' : ''}" data-harg="1">B6</span>${s} ` +
      `<span class="formula-token tok-2 ${state.hActiveArg === 2 ? 'active' : ''}" data-harg="2">${cfg.tableRange}</span>${s} ` +
      `<span class="formula-token tok-3 ${state.hActiveArg === 3 ? 'active' : ''}" data-harg="3">${state.hRowIndex}</span>${s} ` +
      `<span class="formula-token tok-4 ${state.hActiveArg === 4 ? 'active' : ''}" data-harg="4">${modeText}</span>)`;

    const full = state.hUseIfError
      ? `=<span class="tok-fn">IFERROR</span>(${core}${s} "Tidak Ada")`
      : `=${core}`;

    $('#hlookupFormulaBar').innerHTML = full;

    $$('#hlookupFormulaBar [data-harg]').forEach((tok) => {
      tok.addEventListener('click', () => {
        const arg = Number(tok.dataset.harg);
        state.hActiveArg = state.hActiveArg === arg ? null : arg;
        syncHlookupAnatomyUI();
        renderHlookupTable();
      });
    });
  }

  function syncHlookupAnatomyUI() {
    $$('#hlookupAnatomy .anatomy-card').forEach((card) => {
      card.classList.toggle('active', Number(card.dataset.arg) === state.hActiveArg);
    });
    renderHlookupFormulaBar();
  }

  function renderHlookupControls() {
    const cfg = getHCase();
    $('#hKeyLabel').textContent = cfg.keyLabel;
    $('#hSheetTitle').textContent = cfg.title;
    $('#hLookupInput').value = state.hLookup;

    $('#hQuickPills').innerHTML = cfg.quickLookups.map((item) => {
      const isErrDemo = item === 'Jul';
      return `<button class="btn btn-secondary btn-sm" style="padding:4px 9px; font-size:0.75rem; ${isErrDemo ? 'border-color:#fca5a5; color:#dc2626;' : ''}" data-hquick="${escHtml(item)}">${escHtml(item)}${isErrDemo ? ' (#N/A)' : ''}</button>`;
    }).join('');

    $$('[data-hquick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cancelHAnim();
        state.hLookup = btn.dataset.hquick;
        $('#hLookupInput').value = state.hLookup;
        renderHlookupAll();
      });
    });

    let optHtml = '';
    cfg.rowLabels.forEach((lbl, i) => {
      const idx = i + 1;
      optHtml += `<option value="${idx}" ${Number(state.hRowIndex) === idx ? 'selected' : ''}>Baris ${idx} — ${escHtml(lbl)}</option>`;
    });
    const badIdx = cfg.rowLabels.length + 1;
    optHtml += `<option value="${badIdx}" ${Number(state.hRowIndex) === badIdx ? 'selected' : ''}>Baris ${badIdx} — (Demo Error #REF!)</option>`;
    $('#hRowIndex').innerHTML = optHtml;

    $('#hModeFalse').classList.toggle('active', !state.hApprox);
    $('#hModeTrue').classList.toggle('active', state.hApprox);
    $('#hUseIfError').checked = state.hUseIfError;
  }

  function renderHlookupTable(animState = null) {
    const cfg = getHCase();
    const res = computeHlookup();
    const rowIdxZero = Number(state.hRowIndex) - 1;

    let html = '<thead><tr><th class="corner-head"></th><th class="col-head">A (Label)</th>';
    state.hCols.forEach((_, cIdx) => {
      html += `<th class="col-head">${colLetters(cIdx + 1)}</th>`;
    });
    html += '</tr></thead><tbody>';

    cfg.rowLabels.forEach((rowLabel, rIdx) => {
      const fmt = cfg.rowFormats[rIdx] || 'text';
      const isNum = fmt === 'currency' || fmt === 'number' || fmt === 'percent';
      html += `<tr><th class="row-head">${rIdx + 1}</th>`;
      html += `<td class="cell-header">Baris ${rIdx + 1}: ${escHtml(rowLabel)}</td>`;

      state.hCols.forEach((colArr, cIdx) => {
        const val = colArr[rIdx];
        const classes = ['editable'];
        if (isNum) classes.push('num');
        if (rIdx === 0) classes.push('center');

        if (animState) {
          if (animState.scanCol === cIdx && rIdx === 0) classes.push('hl-scan');
          if (animState.matchedCol === cIdx && rIdx === 0) classes.push('hl-match');
          if (animState.pathCol === cIdx && rIdx > 0 && rIdx < animState.pathRow) classes.push('hl-path');
          if (animState.resultCol === cIdx && animState.resultRow === rIdx) classes.push('hl-result');
        } else {
          if (state.hActiveArg === 2) classes.push('hl-table-array');
          if (state.hActiveArg === 1 && rIdx === 0) classes.push('hl-key-band');
          if (state.hActiveArg === 3 && rIdx === rowIdxZero) classes.push('hl-index-band');

          if (!res.error) {
            if (cIdx === res.colIdx && rIdx === 0) classes.push('hl-match');
            if (cIdx === res.colIdx && rIdx > 0 && rIdx < res.rowIdx) classes.push('hl-path');
            if (cIdx === res.colIdx && rIdx === res.rowIdx) classes.push('hl-result');
          }
        }

        html += `
          <td class="${classes.join(' ')}">
            <input type="text" value="${escHtml(val)}" data-hcol="${cIdx}" data-hrow="${rIdx}" title="Klik untuk edit sel ${colLetters(cIdx + 1)}${rIdx + 1}" />
          </td>
        `;
      });

      html += '</tr>';
    });

    html += '</tbody>';
    $('#hlookupTable').innerHTML = html;

    $$('#hlookupTable input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const c = Number(inp.dataset.hcol);
        const r = Number(inp.dataset.hrow);
        const fmt = cfg.rowFormats[r];
        const raw = inp.value.trim();
        if (fmt === 'currency' || fmt === 'number' || fmt === 'percent') {
          const parsed = Number(raw.replace(/[^\d.-]/g, ''));
          state.hCols[c][r] = Number.isNaN(parsed) ? 0 : parsed;
        } else {
          state.hCols[c][r] = raw;
        }
        renderHlookupAll();
      });
    });

    renderHlookupOutput(res);
  }

  function renderHlookupOutput(res) {
    const cfg = getHCase();
    const isErr = Boolean(res.error) && !state.hUseIfError;
    const rescued = Boolean(res.error) && state.hUseIfError;
    const finalVal = rescued ? 'Tidak Ada' : res.value;
    const targetRowLabel = cfg.rowLabels[Number(state.hRowIndex) - 1] || 'Baris Tidak Valid';

    $('#hlookupOutputMini').innerHTML = `
      <thead>
        <tr><th class="corner-head"></th><th class="col-head">B (Kunci Dicari)</th><th class="col-head">C (Hasil Rumus)</th></tr>
      </thead>
      <tbody>
        <tr><th class="row-head">5</th><td class="cell-header">${escHtml(cfg.rowLabels[0])}</td><td class="cell-header">${escHtml(targetRowLabel)}</td></tr>
        <tr>
          <th class="row-head">6</th>
          <td class="hl-match mono">${escHtml(state.hLookup)}</td>
          <td class="${isErr ? 'hl-error' : 'hl-result'} mono">${escHtml(finalVal)}</td>
        </tr>
      </tbody>
    `;

    const banner = $('#hResultBanner');
    banner.classList.toggle('is-error', isErr);
    $('#hResultVal').textContent = finalVal;
    $('#hResultExplain').textContent = rescued
      ? `HLOOKUP menghasilkan ${res.error} (${res.reason}), namun IFERROR mengubahnya menjadi "Tidak Ada".`
      : res.reason;
  }

  function cancelHAnim() {
    state.hAnimId++;
  }

  async function animateHlookup() {
    const myId = ++state.hAnimId;
    const cfg = getHCase();
    const res = computeHlookup();
    const logBody = $('#hStepLogBody');
    const rowIdx = Number(state.hRowIndex);

    if (rowIdx < 1 || rowIdx > cfg.rowLabels.length) {
      logBody.innerHTML = `⛔ Excel memeriksa <strong>row_index_num = ${rowIdx}</strong>.<br>❌ Gagal! Tabel hanya memiliki ${cfg.rowLabels.length} baris → <strong>${res.error}</strong>.`;
      renderHlookupTable();
      return;
    }

    logBody.innerHTML = `🔍 Memindai <strong>Baris 1</strong> secara mendatar dari kiri ke kanan untuk kunci <strong>"${escHtml(state.hLookup)}"</strong>...`;

    const stopCol = res.colIdx >= 0 ? res.colIdx : state.hCols.length - 1;
    for (let c = 0; c <= stopCol; c++) {
      if (state.hAnimId !== myId) return;
      renderHlookupTable({ scanCol: c, matchedCol: -1, pathCol: -1, pathRow: -1, resultCol: -1, resultRow: -1 });
      const curKey = state.hCols[c][0];
      logBody.innerHTML = `➡ Memeriksa sel <strong>${colLetters(c + 1)}1</strong> = "${escHtml(curKey)}" ... ${c === res.colIdx ? '<strong>COCOK! ✓</strong>' : 'geser ke kanan...'}`;
      await sleep(340);
    }

    if (state.hAnimId !== myId) return;

    if (res.colIdx === -1) {
      renderHlookupTable();
      logBody.innerHTML = `❌ Mencapai kolom paling kanan tanpa kecocokan → <strong>${state.hUseIfError ? 'IFERROR → "Tidak Ada"' : '#N/A'}</strong>.`;
      return;
    }

    const excelCol = colLetters(res.colIdx + 1);
    renderHlookupTable({ scanCol: -1, matchedCol: res.colIdx, pathCol: res.colIdx, pathRow: 1, resultCol: -1, resultRow: -1 });
    logBody.innerHTML = `✅ Ditemukan di kolom <strong>${excelCol}</strong>! Sekarang turun ke bawah menuju <strong>Baris ke-${rowIdx}</strong>...`;
    await sleep(400);

    for (let r = 1; r < rowIdx; r++) {
      if (state.hAnimId !== myId) return;
      renderHlookupTable({ scanCol: -1, matchedCol: res.colIdx, pathCol: res.colIdx, pathRow: r + 1, resultCol: -1, resultRow: -1 });
      await sleep(250);
    }

    if (state.hAnimId !== myId) return;
    renderHlookupTable({ scanCol: -1, matchedCol: res.colIdx, pathCol: res.colIdx, pathRow: rowIdx - 1, resultCol: res.colIdx, resultRow: rowIdx - 1 });
    logBody.innerHTML = `🎯 Selesai! Nilai diambil dari sel <strong>${excelCol}${rowIdx}</strong> → <strong>${escHtml(res.value)}</strong>.`;
  }

  function renderHlookupAll() {
    renderHlookupFormulaBar();
    renderHlookupTable();
  }

  function loadHlookupCase(caseKey) {
    cancelHAnim();
    state.hCaseKey = caseKey;
    const cfg = getHCase();
    state.hCols = clone(cfg.cols);
    state.hLookup = cfg.defaultLookup;
    state.hRowIndex = cfg.defaultRowIndex;
    state.hApprox = cfg.defaultApprox;
    state.hUseIfError = false;
    state.hActiveArg = null;

    $$('[data-hcase]').forEach((b) => b.classList.toggle('active', b.dataset.hcase === caseKey));
    renderHlookupControls();
    syncHlookupAnatomyUI();
    renderHlookupAll();
    $('#hStepLogBody').textContent = 'Klik tombol "Demo Animasi Horizontal" untuk melihat Excel memindai Baris 1 dari kiri ke kanan, lalu turun ke baris hasil.';
  }

  function initHlookupModule() {
    $$('[data-hcase]').forEach((btn) => {
      btn.addEventListener('click', () => loadHlookupCase(btn.dataset.hcase));
    });

    $$('#hlookupAnatomy .anatomy-card').forEach((card) => {
      card.addEventListener('click', () => {
        const arg = Number(card.dataset.arg);
        state.hActiveArg = state.hActiveArg === arg ? null : arg;
        syncHlookupAnatomyUI();
        renderHlookupTable();
      });
    });

    $('#hLookupInput').addEventListener('input', (e) => {
      cancelHAnim();
      state.hLookup = e.target.value;
      renderHlookupAll();
    });

    $('#hRowIndex').addEventListener('change', (e) => {
      cancelHAnim();
      state.hRowIndex = Number(e.target.value);
      renderHlookupAll();
    });

    $('#hModeFalse').addEventListener('click', () => {
      cancelHAnim();
      state.hApprox = false;
      $('#hModeFalse').classList.add('active');
      $('#hModeTrue').classList.remove('active');
      renderHlookupAll();
    });

    $('#hModeTrue').addEventListener('click', () => {
      cancelHAnim();
      state.hApprox = true;
      $('#hModeTrue').classList.add('active');
      $('#hModeFalse').classList.remove('active');
      renderHlookupAll();
    });

    $('#hUseIfError').addEventListener('change', (e) => {
      state.hUseIfError = e.target.checked;
      renderHlookupAll();
    });

    $('#btnAnimateHlookup').addEventListener('click', animateHlookup);
    $('#btnResetHlookup').addEventListener('click', () => loadHlookupCase(state.hCaseKey));

    loadHlookupCase('exact');
  }

  /* ------------------------------------------------------------------------
     MODULE 4: PIVOT TABLE Interactive Builder, Slicers, Chart & Raw Data
     ------------------------------------------------------------------------ */
  function getFieldMeta(key) {
    return DATA.pivotFields.find((f) => f.key === key) || { key, label: key, type: 'text' };
  }

  function isMoneyField(key) {
    return key === 'Pendapatan' || key === 'Profit';
  }

  function aggregate(rows, valSpec, grandTotalSum = 0) {
    if (!rows.length) return 0;
    const { key, agg } = valSpec;
    if (agg === 'COUNT') return rows.length;
    const nums = rows.map((r) => Number(r[key]) || 0);
    if (agg === 'SUM') return nums.reduce((a, b) => a + b, 0);
    if (agg === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
    if (agg === 'MAX') return Math.max(...nums);
    if (agg === 'MIN') return Math.min(...nums);
    if (agg === 'PCT') {
      const s = nums.reduce((a, b) => a + b, 0);
      return grandTotalSum > 0 ? (s / grandTotalSum) * 100 : 0;
    }
    return 0;
  }

  function formatAggValue(val, valSpec) {
    if (valSpec.agg === 'COUNT') return fmtNumber(val, 0);
    if (valSpec.agg === 'PCT') return fmtNumber(val, 1) + '%';
    if (isMoneyField(valSpec.key)) return fmtRupiah(val);
    return fmtNumber(val, 1);
  }

  function getAggLabel(valSpec) {
    const names = {
      SUM: 'Sum of',
      AVG: 'Avg of',
      COUNT: 'Count of',
      MAX: 'Max of',
      MIN: 'Min of',
      PCT: '% Total'
    };
    return `${names[valSpec.agg] || valSpec.agg} ${valSpec.key}`;
  }

  function getFilteredPivotRows() {
    return state.pivotCache.filter((row) => {
      // Slicers
      if (state.slicers.Wilayah.size > 0 && !state.slicers.Wilayah.has(row.Wilayah)) return false;
      if (state.slicers.Channel.size > 0 && !state.slicers.Channel.has(row.Channel)) return false;
      // Report Filters
      for (const fKey of state.pivotZones.filters) {
        const chosen = state.pivotFilterValues[fKey];
        if (chosen && chosen !== 'ALL' && String(row[fKey]) !== chosen) return false;
      }
      return true;
    });
  }

  function uniqueOrder(rows, key) {
    const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];
    const set = Array.from(new Set(rows.map((r) => String(r[key]))));
    if (key === 'Bulan') {
      return set.sort((a, b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));
    }
    return set.sort((a, b) => a.localeCompare(b));
  }

  function addFieldToZone(fieldKey, zone) {
    const meta = getFieldMeta(fieldKey);
    if (zone === 'values') {
      const exists = state.pivotZones.values.find((v) => v.key === fieldKey);
      if (!exists) {
        const defaultAgg = meta.type === 'number' ? 'SUM' : 'COUNT';
        state.pivotZones.values.push({ key: fieldKey, agg: defaultAgg });
      }
    } else {
      // Remove from rows/columns/filters first so no duplicate axis
      ['rows', 'columns', 'filters'].forEach((z) => {
        state.pivotZones[z] = state.pivotZones[z].filter((k) => k !== fieldKey);
      });
      if (zone === 'rows') {
        if (state.pivotZones.rows.length >= 2) state.pivotZones.rows.pop();
        state.pivotZones.rows.push(fieldKey);
      } else if (zone === 'columns') {
        state.pivotZones.columns = [fieldKey];
      } else if (zone === 'filters') {
        state.pivotZones.filters.push(fieldKey);
        if (!state.pivotFilterValues[fieldKey]) state.pivotFilterValues[fieldKey] = 'ALL';
      }
    }
    renderPivotAll();
  }

  function removeFieldFromZone(zone, index) {
    if (zone === 'values') {
      state.pivotZones.values.splice(index, 1);
    } else {
      const removed = state.pivotZones[zone].splice(index, 1)[0];
      if (zone === 'filters' && removed) delete state.pivotFilterValues[removed];
    }
    renderPivotAll();
  }

  function renderPivotFieldPanel() {
    // Pool
    $('#pivotFieldPool').innerHTML = DATA.pivotFields.map((f) => `
      <div class="field-chip-row" draggable="true" data-drag-field="${f.key}">
        <div class="field-chip-name">
          <span class="field-type-badge ${f.type === 'number' ? 'is-num' : ''}">${f.type === 'number' ? '123' : 'Abc'}</span>
          <span>${f.label}</span>
        </div>
        <div class="field-quick-btns">
          <button class="fq-btn" title="Masukkan ke Rows" data-qzone="rows" data-qfield="${f.key}">R</button>
          <button class="fq-btn" title="Masukkan ke Columns" data-qzone="columns" data-qfield="${f.key}">C</button>
          <button class="fq-btn" title="Masukkan ke Values" data-qzone="values" data-qfield="${f.key}">V</button>
          <button class="fq-btn" title="Masukkan ke Filters" data-qzone="filters" data-qfield="${f.key}">F</button>
        </div>
      </div>
    `).join('');

    // Drag events
    $$('#pivotFieldPool .field-chip-row').forEach((chip) => {
      chip.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', chip.dataset.dragField);
      });
    });

    // Quick click buttons
    $$('[data-qzone]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addFieldToZone(btn.dataset.qfield, btn.dataset.qzone);
      });
    });

    // Render 4 zones
    const renderSimpleZone = (zoneName, pillClass) => {
      const arr = state.pivotZones[zoneName];
      const container = $('#zone-' + zoneName);
      if (!arr.length) {
        container.innerHTML = '<div class="zone-empty">Seret kolom ke sini...</div>';
        return;
      }
      container.innerHTML = arr.map((k, idx) => `
        <div class="zone-pill ${pillClass}">
          <span>${escHtml(k)}</span>
          <button class="zone-remove" data-rmzone="${zoneName}" data-rmidx="${idx}" title="Hapus">×</button>
        </div>
      `).join('');
    };

    renderSimpleZone('filters', 'zone-flt');
    renderSimpleZone('columns', 'zone-col');
    renderSimpleZone('rows', '');

    // Values zone with aggregation dropdown
    const valZone = $('#zone-values');
    if (!state.pivotZones.values.length) {
      valZone.innerHTML = '<div class="zone-empty">Seret angka ke sini...</div>';
    } else {
      valZone.innerHTML = state.pivotZones.values.map((v, idx) => `
        <div class="zone-pill zone-val">
          <span>${escHtml(v.key)}</span>
          <div style="display:flex; align-items:center; gap:3px;">
            <select data-val-agg="${idx}" aria-label="Fungsi agregasi ${v.key}">
              <option value="SUM" ${v.agg === 'SUM' ? 'selected' : ''}>SUM</option>
              <option value="AVG" ${v.agg === 'AVG' ? 'selected' : ''}>AVG</option>
              <option value="COUNT" ${v.agg === 'COUNT' ? 'selected' : ''}>COUNT</option>
              <option value="MAX" ${v.agg === 'MAX' ? 'selected' : ''}>MAX</option>
              <option value="MIN" ${v.agg === 'MIN' ? 'selected' : ''}>MIN</option>
              <option value="PCT" ${v.agg === 'PCT' ? 'selected' : ''}>% Total</option>
            </select>
            <button class="zone-remove" data-rmzone="values" data-rmidx="${idx}" title="Hapus">×</button>
          </div>
        </div>
      `).join('');
    }

    // Bind remove & agg change
    $$('[data-rmzone]').forEach((btn) => {
      btn.addEventListener('click', () => removeFieldFromZone(btn.dataset.rmzone, Number(btn.dataset.rmidx)));
    });
    $$('[data-val-agg]').forEach((sel) => {
      sel.addEventListener('change', () => {
        state.pivotZones.values[Number(sel.dataset.valAgg)].agg = sel.value;
        renderPivotOutputAndChart();
      });
    });
  }

  function renderPivotSlicersAndFilters() {
    // Slicers for Wilayah and Channel
    const allWilayah = uniqueOrder(state.pivotCache, 'Wilayah');
    const allChannel = uniqueOrder(state.pivotCache, 'Channel');

    const renderSlicer = (field, values, containerId) => {
      const activeSet = state.slicers[field];
      $(containerId).innerHTML = values.map((v) => {
        const isOn = activeSet.size === 0 || activeSet.has(v);
        return `<button class="slicer-btn ${isOn ? 'active' : ''}" data-sfield="${field}" data-sval="${escHtml(v)}">${escHtml(v)}</button>`;
      }).join('');
    };

    renderSlicer('Wilayah', allWilayah, '#slicerWilayah');
    renderSlicer('Channel', allChannel, '#slicerChannel');

    $$('.slicer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.sfield;
        const val = btn.dataset.sval;
        const set = state.slicers[field];
        const allVals = uniqueOrder(state.pivotCache, field);
        if (set.size === 0) {
          // From "all" -> select just this clicked value
          set.add(val);
        } else if (set.has(val)) {
          set.delete(val);
        } else {
          set.add(val);
          if (set.size === allVals.length) set.clear();
        }
        renderPivotSlicersAndFilters();
        renderPivotOutputAndChart();
      });
    });

    // Report Filters bar (fields dropped into Filters zone)
    const fBar = $('#pivotFilterBar');
    if (!state.pivotZones.filters.length) {
      fBar.style.display = 'none';
      fBar.innerHTML = '';
    } else {
      fBar.style.display = 'flex';
      fBar.innerHTML = state.pivotZones.filters.map((fKey) => {
        const opts = uniqueOrder(state.pivotCache, fKey);
        const cur = state.pivotFilterValues[fKey] || 'ALL';
        return `
          <div class="slicer-box" style="flex:0 1 auto; min-width:190px; padding:8px 12px;">
            <div class="slicer-head" style="margin-bottom:5px;"><span>▽ Filter: ${escHtml(fKey)}</span></div>
            <select data-rfilter="${escHtml(fKey)}" style="width:100%; padding:5px 8px; border:1px solid var(--border-strong); border-radius:7px; font-size:0.82rem; font-weight:600;">
              <option value="ALL" ${cur === 'ALL' ? 'selected' : ''}>(Semua ${escHtml(fKey)})</option>
              ${opts.map((o) => `<option value="${escHtml(o)}" ${cur === o ? 'selected' : ''}>${escHtml(o)}</option>`).join('')}
            </select>
          </div>
        `;
      }).join('');

      $$('[data-rfilter]').forEach((sel) => {
        sel.addEventListener('change', () => {
          state.pivotFilterValues[sel.dataset.rfilter] = sel.value;
          renderPivotOutputAndChart();
        });
      });
    }
  }

  function renderPivotOutputAndChart() {
    const filtered = getFilteredPivotRows();
    $('#pivotSummaryCount').textContent = `${filtered.length} dari ${state.pivotCache.length} transaksi dihitung`;

    const rowFields = state.pivotZones.rows;
    const colField = state.pivotZones.columns[0] || null;
    const valSpecs = state.pivotZones.values;
    const tableEl = $('#pivotOutputTable');

    if (!valSpecs.length && !rowFields.length && !colField) {
      tableEl.innerHTML = `
        <tbody>
          <tr>
            <td style="padding:36px; text-align:center; color:var(--text-muted);">
              <strong>Pivot Table masih kosong.</strong><br/>
              Seret kolom ke <em>Rows</em>, <em>Columns</em>, dan <em>Values</em> di panel kanan — atau klik salah satu <strong>Skenario Demo Cepat</strong> di atas!
            </td>
          </tr>
        </tbody>
      `;
      renderPivotChart([], null);
      return;
    }

    const activeVals = valSpecs.length ? valSpecs : [{ key: 'Pendapatan', agg: 'COUNT' }];
    const colValues = colField ? uniqueOrder(filtered, colField) : [];

    // Precompute grand sums for % Total
    const grandSums = activeVals.map((vs) =>
      filtered.reduce((acc, r) => acc + (Number(r[vs.key]) || 0), 0)
    );

    // Build Headers
    let headCols = [];
    if (colField) {
      colValues.forEach((cv) => {
        activeVals.forEach((vs) => {
          headCols.push({ colVal: cv, vs, label: activeVals.length > 1 ? `${cv} (${getAggLabel(vs)})` : cv });
        });
      });
    } else {
      activeVals.forEach((vs) => {
        headCols.push({ colVal: null, vs, label: getAggLabel(vs) });
      });
    }

    const totalColCount = 1 + headCols.length + (colField ? activeVals.length : 0);
    let html = '<thead><tr><th class="corner-head"></th>';
    for (let i = 0; i < totalColCount; i++) {
      html += `<th class="col-head">${colLetters(i)}</th>`;
    }
    html += '</tr></thead><tbody>';

    // Row 1: Column Titles
    let excelRowNum = 1;
    const rowTitle = rowFields.length ? rowFields.join(' → ') : 'Ringkasan Total';
    html += `<tr><th class="row-head">${excelRowNum++}</th><td class="cell-header">${escHtml(rowTitle)}</td>`;
    headCols.forEach((hc) => {
      html += `<td class="cell-header num">${escHtml(hc.label)}</td>`;
    });
    if (colField) {
      activeVals.forEach((vs) => {
        html += `<td class="cell-header num">Grand Total${activeVals.length > 1 ? ' (' + vs.key + ')' : ''}</td>`;
      });
    }
    html += '</tr>';

    const chartData = [];

    // Helper to render metric cells for a slice of rows
    const renderMetricCells = (sliceRows, isTotalRow = false) => {
      let cells = '';
      const cls = isTotalRow ? 'num pivot-total-row' : 'num';
      headCols.forEach((hc) => {
        const sub = hc.colVal !== null ? sliceRows.filter((r) => String(r[hc.colVal === null ? '' : colField]) === hc.colVal) : sliceRows;
        const vIdx = activeVals.indexOf(hc.vs);
        const val = aggregate(sub, hc.vs, grandSums[vIdx]);
        cells += `<td class="${cls}">${formatAggValue(val, hc.vs)}</td>`;
      });
      if (colField) {
        activeVals.forEach((vs, vIdx) => {
          const val = aggregate(sliceRows, vs, grandSums[vIdx]);
          cells += `<td class="num ${isTotalRow ? 'pivot-total-row' : 'pivot-total-col'}">${formatAggValue(val, vs)}</td>`;
        });
      }
      return cells;
    };

    if (rowFields.length === 0) {
      html += `<tr><th class="row-head">${excelRowNum++}</th><td class="pivot-total-row">Grand Total</td>${renderMetricCells(filtered, true)}</tr>`;
      if (colField) {
        colValues.forEach((cv) => {
          const sub = filtered.filter((r) => String(r[colField]) === cv);
          chartData.push({ label: cv, value: aggregate(sub, activeVals[0], grandSums[0]) });
        });
      }
    } else if (rowFields.length === 1) {
      const rf = rowFields[0];
      const groups = uniqueOrder(filtered, rf);
      groups.forEach((g) => {
        const sub = filtered.filter((r) => String(r[rf]) === g);
        html += `<tr><th class="row-head">${excelRowNum++}</th><td><strong>${escHtml(g)}</strong></td>${renderMetricCells(sub)}</tr>`;
        chartData.push({ label: g, value: aggregate(sub, activeVals[0], grandSums[0]) });
      });
      html += `<tr><th class="row-head">${excelRowNum++}</th><td class="pivot-total-row">Grand Total</td>${renderMetricCells(filtered, true)}</tr>`;
    } else {
      // 2-level row grouping
      const [rf1, rf2] = rowFields;
      const g1List = uniqueOrder(filtered, rf1);
      g1List.forEach((g1) => {
        const sub1 = filtered.filter((r) => String(r[rf1]) === g1);
        html += `<tr><th class="row-head">${excelRowNum++}</th><td class="pivot-group-row">▾ ${escHtml(g1)}</td>${renderMetricCells(sub1)}</tr>`;
        chartData.push({ label: g1, value: aggregate(sub1, activeVals[0], grandSums[0]) });

        const g2List = uniqueOrder(sub1, rf2);
        g2List.forEach((g2) => {
          const sub2 = sub1.filter((r) => String(r[rf2]) === g2);
          html += `<tr><th class="row-head">${excelRowNum++}</th><td class="pivot-subrow">${escHtml(g2)}</td>${renderMetricCells(sub2)}</tr>`;
        });
      });
      html += `<tr><th class="row-head">${excelRowNum++}</th><td class="pivot-total-row">Grand Total</td>${renderMetricCells(filtered, true)}</tr>`;
    }

    html += '</tbody>';
    tableEl.innerHTML = html;

    renderPivotChart(chartData, activeVals[0]);
  }

  function renderPivotChart(items, primarySpec) {
    const barsEl = $('#pivotChartBars');
    if (!items.length || !primarySpec) {
      $('#pivotChartMetric').textContent = 'Belum ada data';
      barsEl.innerHTML = '<div class="text-muted" style="font-style:italic;">Tambahkan minimal 1 field ke Rows atau Columns untuk menampilkan PivotChart.</div>';
      return;
    }

    $('#pivotChartMetric').textContent = getAggLabel(primarySpec);
    const maxVal = Math.max(...items.map((i) => i.value), 1);

    barsEl.innerHTML = items.map((item) => {
      const pct = Math.max(2, (item.value / maxVal) * 100);
      return `
        <div class="chart-row">
          <div class="chart-label" title="${escHtml(item.label)}">${escHtml(item.label)}</div>
          <div class="chart-track"><div class="chart-fill" style="width:${pct.toFixed(1)}%"></div></div>
          <div class="chart-val">${formatAggValue(item.value, primarySpec)}</div>
        </div>
      `;
    }).join('');
  }

  function renderPivotRawTable() {
    $('#rawRowCount').textContent = state.pivotRaw.length;
    const cols = ['ID', 'Bulan', 'Wilayah', 'Kategori', 'Produk', 'Sales', 'Channel', 'Qty', 'Pendapatan', 'Profit'];

    let html = '<thead><tr><th class="corner-head"></th>';
    cols.forEach((_, i) => {
      html += `<th class="col-head">${colLetters(i)}</th>`;
    });
    html += '</tr></thead><tbody><tr><th class="row-head">1</th>';
    cols.forEach((c) => {
      html += `<td class="cell-header">${c}</td>`;
    });
    html += '</tr>';

    state.pivotRaw.forEach((row, idx) => {
      html += `<tr><th class="row-head">${idx + 2}</th>`;
      cols.forEach((c) => {
        if (c === 'Pendapatan' || c === 'Profit') {
          html += `<td class="num">${fmtRupiah(row[c])}</td>`;
        } else if (c === 'Qty') {
          html += `<td class="num">${row[c]}</td>`;
        } else {
          html += `<td>${escHtml(row[c])}</td>`;
        }
      });
      html += '</tr>';
    });

    html += '</tbody>';
    $('#pivotRawTable').innerHTML = html;
  }

  function renderPivotAll() {
    renderPivotFieldPanel();
    renderPivotSlicersAndFilters();
    renderPivotOutputAndChart();
    renderPivotRawTable();
    $('#pivotDirtyBadge').style.display = state.pivotDirty ? 'inline-flex' : 'none';
  }

  function applyPivotPreset(name) {
    state.slicers.Wilayah.clear();
    state.slicers.Channel.clear();
    state.pivotFilterValues = {};

    if (name === 'wilayah') {
      state.pivotZones = {
        filters: [],
        columns: [],
        rows: ['Wilayah'],
        values: [
          { key: 'Pendapatan', agg: 'SUM' },
          { key: 'Profit', agg: 'SUM' }
        ]
      };
    } else if (name === 'matrix') {
      state.pivotZones = {
        filters: [],
        columns: ['Bulan'],
        rows: ['Kategori'],
        values: [{ key: 'Pendapatan', agg: 'SUM' }]
      };
    } else if (name === 'sales') {
      state.pivotZones = {
        filters: [],
        columns: [],
        rows: ['Sales'],
        values: [
          { key: 'Pendapatan', agg: 'SUM' },
          { key: 'Profit', agg: 'AVG' },
          { key: 'Qty', agg: 'COUNT' }
        ]
      };
    } else if (name === 'channel') {
      state.pivotZones = {
        filters: ['Bulan'],
        columns: ['Channel'],
        rows: ['Wilayah', 'Kategori'],
        values: [{ key: 'Profit', agg: 'SUM' }]
      };
      state.pivotFilterValues = { Bulan: 'ALL' };
    } else if (name === 'reset') {
      state.pivotZones = { filters: [], columns: [], rows: [], values: [] };
    }

    // Highlight active preset button
    $$('#pivotPresets button').forEach((btn) => {
      const isAct = btn.dataset.preset === name && name !== 'reset';
      btn.className = isAct ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    });

    renderPivotAll();
  }

  function initPivotModule() {
    // Drop zones drag-and-drop listeners
    $$('.drop-zone').forEach((dz) => {
      dz.addEventListener('dragover', (e) => {
        e.preventDefault();
        dz.classList.add('drag-over');
      });
      dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('drag-over');
        const fieldKey = e.dataTransfer.getData('text/plain');
        if (fieldKey) addFieldToZone(fieldKey, dz.dataset.zone);
      });
    });

    // Presets
    $$('#pivotPresets button').forEach((btn) => {
      btn.addEventListener('click', () => applyPivotPreset(btn.dataset.preset));
    });

    // Result vs Raw Data tabs
    $('#tabPivotResult').addEventListener('click', () => {
      state.pivotView = 'result';
      $('#tabPivotResult').classList.add('active');
      $('#tabPivotRaw').classList.remove('active');
      $('#pivotResultPane').style.display = 'block';
      $('#pivotRawPane').style.display = 'none';
    });

    $('#tabPivotRaw').addEventListener('click', () => {
      state.pivotView = 'raw';
      $('#tabPivotRaw').classList.add('active');
      $('#tabPivotResult').classList.remove('active');
      $('#pivotResultPane').style.display = 'none';
      $('#pivotRawPane').style.display = 'block';
    });

    // Clear slicers
    $('#clearSlicerWilayah').addEventListener('click', () => {
      state.slicers.Wilayah.clear();
      renderPivotSlicersAndFilters();
      renderPivotOutputAndChart();
    });
    $('#clearSlicerChannel').addEventListener('click', () => {
      state.slicers.Channel.clear();
      renderPivotSlicersAndFilters();
      renderPivotOutputAndChart();
    });

    // Add new transaction form
    $('#addTxForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const nextNum = String(state.pivotRaw.length + 1).padStart(2, '0');
      const kategori = fd.get('Kategori');
      const prodMap = { Elektronik: 'Laptop Pro 14', Aksesoris: 'Mouse Wireless', Furnitur: 'Kursi Ergonomis' };

      state.pivotRaw.push({
        ID: `TRX-${nextNum}`,
        Bulan: fd.get('Bulan'),
        Wilayah: fd.get('Wilayah'),
        Kategori: kategori,
        Produk: prodMap[kategori] || 'Produk Baru',
        Sales: fd.get('Sales'),
        Channel: fd.get('Channel'),
        Qty: Number(fd.get('Qty')) || 1,
        Pendapatan: Number(fd.get('Pendapatan')) || 0,
        Profit: Number(fd.get('Profit')) || 0
      });

      state.pivotDirty = true;
      renderPivotRawTable();
      $('#pivotDirtyBadge').style.display = 'inline-flex';
      // Scroll raw table to bottom
      const scroller = $('#pivotRawTable').closest('.sheet-scroll');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });

    // Refresh Pivot button
    $('#btnRefreshPivot').addEventListener('click', () => {
      state.pivotCache = clone(state.pivotRaw);
      state.pivotDirty = false;
      renderPivotAll();
      // Jump to result pane so user sees updated Pivot
      $('#tabPivotResult').click();
    });

    renderPivotAll();
  }

  /* ------------------------------------------------------------------------
     MODULE 5: Practice Formula Challenges & Conceptual Quiz
     ------------------------------------------------------------------------ */
  function normalizeFormula(str) {
    return str
      .trim()
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, '')
      .replace(/;/g, ',')
      .toUpperCase();
  }

  function renderChallengeNav() {
    $('#challengeNav').innerHTML = DATA.challenges.map((ch, i) => {
      const solved = state.solvedChallenges.has(ch.id);
      const active = i === state.activeChallengeIdx;
      return `<button class="ch-dot ${active ? 'active' : ''} ${solved ? 'solved' : ''}" data-chidx="${i}">
        ${solved ? '✓ ' : ''}Soal ${i + 1}: ${ch.badge}
      </button>`;
    }).join('');

    $$('[data-chidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeChallengeIdx = Number(btn.dataset.chidx);
        $('#chFormulaInput').value = '';
        $('#chFeedback').className = 'feedback-box';
        renderChallenge();
      });
    });

    $('#challengeScoreBadge').textContent = `Skor Tantangan: ${state.solvedChallenges.size} / ${DATA.challenges.length}`;
  }

  function renderChallenge() {
    const ch = DATA.challenges[state.activeChallengeIdx];
    renderChallengeNav();

    $('#chBadge').textContent = ch.badge;
    $('#chTitle').textContent = `Tantangan ${ch.id}: ${ch.title}`;
    $('#chPrompt').textContent = ch.prompt;
    $('#chTargetLabel').textContent = `Target Sel: ${ch.targetCell}`;
    $('#chNameBox').textContent = ch.targetCell;
    $('#chLookupIndicator').textContent = `${ch.lookupBox.cell} = ${ch.lookupBox.value}`;
    $('#chExpectedDisplay').textContent = ch.expectedDisplay;

    // Render Reference Table
    let html = '';
    if (ch.isHorizontal) {
      html += '<thead><tr><th class="corner-head"></th>';
      ch.hHeaders.forEach((_, i) => {
        html += `<th class="col-head">${colLetters(i)}</th>`;
      });
      html += '</tr></thead><tbody><tr><th class="row-head">1</th>';
      ch.hHeaders.forEach((h, i) => {
        html += `<td class="${i === 0 ? 'cell-header' : 'cell-header center'}">${escHtml(h)}</td>`;
      });
      html += '</tr>';
      ch.hRows.forEach((row, rIdx) => {
        html += `<tr><th class="row-head">${rIdx + 2}</th>`;
        row.forEach((val, cIdx) => {
          html += `<td class="${cIdx === 0 ? 'cell-header' : 'num'}">${escHtml(val)}</td>`;
        });
        html += '</tr>';
      });
      html += '</tbody>';
    } else {
      html += '<thead><tr><th class="corner-head"></th>';
      ch.tableHeaders.forEach((_, i) => {
        html += `<th class="col-head">${colLetters(i)}</th>`;
      });
      html += '</tr></thead><tbody><tr><th class="row-head">1</th>';
      ch.tableHeaders.forEach((h) => {
        html += `<td class="cell-header">${escHtml(h)}</td>`;
      });
      html += '</tr>';
      ch.tableRows.forEach((row, rIdx) => {
        html += `<tr><th class="row-head">${rIdx + 2}</th>`;
        row.forEach((val) => {
          const isNum = /^\d+$/.test(val);
          html += `<td class="${isNum ? 'num' : ''}">${isNum && Number(val) >= 10000 ? fmtRupiah(val) : escHtml(val)}</td>`;
        });
        html += '</tr>';
      });
      html += '</tbody>';
    }

    $('#chTable').innerHTML = html;
  }

  function checkChallenge() {
    const ch = DATA.challenges[state.activeChallengeIdx];
    const input = $('#chFormulaInput').value || '';
    const norm = normalizeFormula(input);
    const fb = $('#chFeedback');

    if (!input.trim()) {
      fb.className = 'feedback-box show error';
      fb.innerHTML = 'Silakan tulis rumus Anda terlebih dahulu (diawali tanda <code>=</code>).';
      return;
    }

    if (ch.validate(norm)) {
      state.solvedChallenges.add(ch.id);
      renderChallengeNav();
      fb.className = 'feedback-box show success';
      fb.innerHTML = `<strong>🎉 Tepat Sekali!</strong> Rumus Anda valid dan menghasilkan <strong>${escHtml(ch.expectedDisplay)}</strong>. Lanjut ke tantangan berikutnya!`;
    } else {
      fb.className = 'feedback-box show error';
      fb.innerHTML = `<strong>Belum tepat.</strong> Pastikan diawali <code>=</code>, alamat sel dan urutan argumen sesuai soal. Klik <em>Lihat Petunjuk</em> jika butuh bantuan.`;
    }
  }

  function renderQuiz() {
    const container = $('#quizContainer');
    let correctCount = 0;

    container.innerHTML = DATA.quizQuestions.map((item, qIdx) => {
      const chosen = state.quizAnswers[qIdx];
      const answered = chosen !== undefined;
      if (answered && chosen === item.correct) correctCount++;

      return `
        <div class="card" style="padding:16px 18px; background:var(--bg-subtle);">
          <div style="font-size:0.75rem; font-weight:800; color:var(--excel-green); margin-bottom:6px;">PERTANYAAN ${qIdx + 1}</div>
          <h4 style="font-size:0.95rem; margin-bottom:12px;">${escHtml(item.q)}</h4>
          <div style="display:grid; gap:7px;">
            ${item.options.map((opt, oIdx) => {
              let cls = 'quiz-option';
              if (answered) {
                if (oIdx === item.correct) cls += ' correct';
                else if (oIdx === chosen) cls += ' wrong';
              }
              return `<button class="${cls}" data-q="${qIdx}" data-o="${oIdx}" ${answered ? 'disabled' : ''}>
                <strong style="flex-shrink:0;">${String.fromCharCode(65 + oIdx)}.</strong>
                <span>${escHtml(opt)}</span>
              </button>`;
            }).join('')}
          </div>
          ${answered ? `<div class="feedback-box show ${chosen === item.correct ? 'success' : 'error'}" style="margin-top:10px; font-size:0.82rem;">
            <strong>${chosen === item.correct ? '✓ Benar!' : '✕ Kurang tepat.'}</strong> ${escHtml(item.explain)}
          </div>` : ''}
        </div>
      `;
    }).join('');

    $('#quizScoreBadge').textContent = `Skor Kuis: ${correctCount} / ${DATA.quizQuestions.length}`;

    $$('.quiz-option:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quizAnswers[Number(btn.dataset.q)] = Number(btn.dataset.o);
        renderQuiz();
      });
    });
  }

  function initPracticeModule() {
    renderChallenge();
    renderQuiz();

    $('#btnCheckChallenge').addEventListener('click', checkChallenge);
    $('#chFormulaInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') checkChallenge();
    });

    $('#btnHintChallenge').addEventListener('click', () => {
      const ch = DATA.challenges[state.activeChallengeIdx];
      const fb = $('#chFeedback');
      fb.className = 'feedback-box show info';
      fb.innerHTML = `<strong>💡 Petunjuk:</strong> ${escHtml(applySep(ch.hint))}`;
    });

    $('#btnSolveChallenge').addEventListener('click', () => {
      const ch = DATA.challenges[state.activeChallengeIdx];
      $('#chFormulaInput').value = applySep(ch.sampleAnswer);
      checkChallenge();
    });

    $('#btnResetQuiz').addEventListener('click', () => {
      state.quizAnswers = {};
      renderQuiz();
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Everything
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initTopbar();
    initCellExplorer();
    initRefDemo();
    initBasicModule();
    initVlookupModule();
    initHlookupModule();
    initPivotModule();
    initPracticeModule();
  });
})();
