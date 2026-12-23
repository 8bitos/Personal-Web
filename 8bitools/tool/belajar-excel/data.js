/* ==========================================================================
   ExcelLab — Datasets, Curriculum Metadata, Challenges & Quiz Bank
   ========================================================================== */

window.EXCEL_LAB_DATA = {
  /* ------------------------------------------------------------------------
     1. Modul Fondasi: Fungsi Esensial & Mini-Spreadsheet Nilai/Penjualan
     ------------------------------------------------------------------------ */
  basicFunctions: [
    {
      id: 'SUM',
      name: 'SUM',
      category: 'Matematika',
      syntax: '=SUM(E2:E7)',
      desc: 'Menjumlahkan seluruh angka dalam rentang sel tertentu secara instan.',
      benefit: 'Menghitung total penjualan, total biaya, atau total skor tanpa menjumlahkan satu per satu.',
      sampleFormula: '=SUM(E2:E7)',
      explain: 'Menjumlahkan seluruh nilai pada kolom Total Penjualan (E2 sampai E7).'
    },
    {
      id: 'AVERAGE',
      name: 'AVERAGE',
      category: 'Statistik',
      syntax: '=AVERAGE(C2:C7)',
      desc: 'Menghitung nilai rata-rata aritmetika dari sekumpulan data angka.',
      benefit: 'Melihat performa rata-rata nilai siswa, rata-rata omzet bulanan, atau KPI tim.',
      sampleFormula: '=AVERAGE(C2:C7)',
      explain: 'Menghitung rata-rata Unit Terjual dari sel C2 sampai C7.'
    },
    {
      id: 'MAX_MIN',
      name: 'MAX & MIN',
      category: 'Statistik',
      syntax: '=MAX(E2:E7)',
      desc: 'Mencari nilai tertinggi (MAX) atau nilai terendah (MIN) pada rentang data.',
      benefit: 'Langsung menemukan produk terlaris, harga termurah, atau nilai ujian tertinggi.',
      sampleFormula: '=MAX(E2:E7)',
      explain: 'Menampilkan angka Total Penjualan terbesar di kolom E (E2:E7).'
    },
    {
      id: 'IF',
      name: 'IF',
      category: 'Logika',
      syntax: '=IF(E2>=50000000{SEP} "Target Tercapai"{SEP} "Perlu Dorongan")',
      desc: 'Menguji suatu kondisi logika dan mengembalikan hasil berbeda jika BENAR atau SALAH.',
      benefit: 'Otomatisasi status Lulus/Remedial, Bonus/Tidak, atau Kategori Prioritas.',
      sampleFormula: '=IF(E2>=50000000{SEP} "Target Tercapai"{SEP} "Perlu Dorongan")',
      explain: 'Jika Total Penjualan baris 2 (E2) ≥ Rp 50.000.000, tampilkan "Target Tercapai", jika tidak tampilkan "Perlu Dorongan".'
    },
    {
      id: 'SUMIF',
      name: 'SUMIF',
      category: 'Kondisional',
      syntax: '=SUMIF(B2:B7{SEP} "Elektronik"{SEP} E2:E7)',
      desc: 'Menjumlahkan angka HANYA untuk baris yang memenuhi kriteria tertentu.',
      benefit: 'Menghitung total penjualan khusus kategori "Elektronik" atau cabang "Jakarta" saja.',
      sampleFormula: '=SUMIF(B2:B7{SEP} "Elektronik"{SEP} E2:E7)',
      explain: 'Mencari "Elektronik" di B2:B7, lalu menjumlahkan Total Penjualan yang sejajar di E2:E7.'
    },
    {
      id: 'COUNTIF',
      name: 'COUNTIF',
      category: 'Kondisional',
      syntax: '=COUNTIF(B2:B7{SEP} "Elektronik")',
      desc: 'Menghitung berapa banyak sel yang memenuhi syarat atau kriteria tertentu.',
      benefit: 'Menghitung jumlah karyawan hadir, jumlah produk kategori tertentu, atau jumlah siswa lulus.',
      sampleFormula: '=COUNTIF(B2:B7{SEP} "Elektronik")',
      explain: 'Menghitung ada berapa baris di B2:B7 yang kategorinya "Elektronik".'
    }
  ],

  basicSheetRows: [
    { produk: 'Laptop Pro 14', kategori: 'Elektronik', unit: 8, harga: 9500000 },
    { produk: 'Mouse Wireless', kategori: 'Aksesoris', unit: 45, harga: 150000 },
    { produk: 'Monitor 27" 4K', kategori: 'Elektronik', unit: 12, harga: 3800000 },
    { produk: 'Keyboard Mekanikal', kategori: 'Aksesoris', unit: 24, harga: 550000 },
    { produk: 'Kursi Ergonomis', kategori: 'Furnitur', unit: 6, harga: 2400000 },
    { produk: 'Webcam Full HD', kategori: 'Elektronik', unit: 18, harga: 480000 }
  ],

  /* ------------------------------------------------------------------------
     2. Modul VLOOKUP: 2 Kasus Interaktif (Exact Match & Approximate Match)
     ------------------------------------------------------------------------ */
  vlookupCases: {
    exact: {
      id: 'exact',
      title: 'Kasus 1: Katalog Harga Produk (Exact Match / FALSE)',
      subtitle: 'Mencari data produk berdasarkan Kode Barang yang harus sama persis.',
      keyLabel: 'Kode Produk (lookup_value)',
      tableRange: '$A$2:$D$7',
      headers: ['Kode Produk', 'Nama Produk', 'Kategori', 'Harga Satuan (Rp)'],
      colFormats: ['text', 'text', 'text', 'currency'],
      defaultLookup: 'PRD-003',
      defaultColIndex: 4,
      defaultApprox: false,
      quickLookups: ['PRD-001', 'PRD-002', 'PRD-003', 'PRD-004', 'PRD-005', 'PRD-006', 'PRD-999'],
      rows: [
        ['PRD-001', 'Laptop Ultra 14"', 'Elektronik', 11500000],
        ['PRD-002', 'Mouse Ergonomis', 'Aksesoris', 245000],
        ['PRD-003', 'Monitor IPS 24"', 'Elektronik', 2150000],
        ['PRD-004', 'Headset Noise Cancel', 'Audio', 1350000],
        ['PRD-005', 'Meja Kerja Minimalis', 'Furnitur', 1850000],
        ['PRD-006', 'SSD NVMe 1TB', 'Penyimpanan', 1290000]
      ]
    },
    approx: {
      id: 'approx',
      title: 'Kasus 2: Konversi Nilai & Predikat (Approximate Match / TRUE)',
      subtitle: 'Mencocokkan rentang nilai ujian (0–100) ke Grade & Keterangan. Kolom 1 WAJIB urut naik!',
      keyLabel: 'Nilai Ujian (0 - 100)',
      tableRange: '$A$2:$D$6',
      headers: ['Batas Min Nilai', 'Grade', 'Predikat', 'Bobot IPK'],
      colFormats: ['number', 'text', 'text', 'decimal'],
      defaultLookup: '84',
      defaultColIndex: 2,
      defaultApprox: true,
      quickLookups: ['45', '62', '73', '84', '92', '100'],
      rows: [
        [0, 'E', 'Tidak Lulus', 0.0],
        [55, 'D', 'Kurang', 1.0],
        [68, 'C', 'Cukup', 2.0],
        [78, 'B', 'Baik', 3.0],
        [88, 'A', 'Sangat Baik', 4.0]
      ]
    }
  },

  /* ------------------------------------------------------------------------
     3. Modul HLOOKUP: 2 Kasus Interaktif (Exact Match & Approximate Match)
     ------------------------------------------------------------------------ */
  hlookupCases: {
    exact: {
      id: 'exact',
      title: 'Kasus 1: Target & Bonus Bulanan (Exact Match / FALSE)',
      subtitle: 'Tabel disusun mendatar (header bulan di Baris 1). Ambil Target, Bonus %, atau PIC berdasarkan bulan.',
      keyLabel: 'Pilih Bulan (lookup_value)',
      tableRange: '$B$1:$G$4',
      rowLabels: ['Bulan (Kunci)', 'Target Omzet (Rp)', 'Bonus Komisi (%)', 'Koordinator PIC'],
      rowFormats: ['text', 'currency', 'percent', 'text'],
      defaultLookup: 'Mar',
      defaultRowIndex: 2,
      defaultApprox: false,
      quickLookups: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul'],
      cols: [
        ['Jan', 120000000, 3, 'Andi'],
        ['Feb', 135000000, 3.5, 'Budi'],
        ['Mar', 150000000, 4, 'Citra'],
        ['Apr', 145000000, 4, 'Dewi'],
        ['Mei', 165000000, 5, 'Eko'],
        ['Jun', 180000000, 6, 'Fajar']
      ]
    },
    approx: {
      id: 'approx',
      title: 'Kasus 2: Diskon Grosir Berdasarkan Qty (Approximate Match / TRUE)',
      subtitle: 'Baris 1 berisi batas minimum pembelian (urut naik dari kiri ke kanan). Cocok untuk diskon bertingkat!',
      keyLabel: 'Jumlah Pembelian (Qty)',
      tableRange: '$B$1:$F$4',
      rowLabels: ['Min. Pembelian (Unit)', 'Diskon (%)', 'Tier Pembeli', 'Gratis Ongkir'],
      rowFormats: ['number', 'percent', 'text', 'text'],
      defaultLookup: '32',
      defaultRowIndex: 2,
      defaultApprox: true,
      quickLookups: ['3', '12', '32', '60', '120'],
      cols: [
        [1, 0, 'Retail', 'Tidak'],
        [10, 5, 'Reseller Bronze', 'Tidak'],
        [25, 10, 'Reseller Silver', 'Ya (Pulau Jawa)'],
        [50, 15, 'Distributor Gold', 'Ya (Nasional)'],
        [100, 22, 'Partner Platinum', 'Ya (Prioritas)']
      ]
    }
  },

  /* ------------------------------------------------------------------------
     4. Modul Pivot Table: Dataset Transaksi Penjualan Ritel (24 baris realistis)
     ------------------------------------------------------------------------ */
  pivotFields: [
    { key: 'Bulan', label: 'Bulan', type: 'text' },
    { key: 'Wilayah', label: 'Wilayah', type: 'text' },
    { key: 'Kategori', label: 'Kategori', type: 'text' },
    { key: 'Produk', label: 'Produk', type: 'text' },
    { key: 'Sales', label: 'Salesperson', type: 'text' },
    { key: 'Channel', label: 'Channel', type: 'text' },
    { key: 'Qty', label: 'Qty (Unit)', type: 'number' },
    { key: 'Pendapatan', label: 'Pendapatan (Rp)', type: 'number' },
    { key: 'Profit', label: 'Profit (Rp)', type: 'number' }
  ],

  pivotRawData: [
    { ID: 'TRX-01', Bulan: 'Jan', Wilayah: 'Jakarta', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Rina', Channel: 'Online', Qty: 4, Pendapatan: 42000000, Profit: 6800000 },
    { ID: 'TRX-02', Bulan: 'Jan', Wilayah: 'Jakarta', Kategori: 'Aksesoris', Produk: 'Mouse Wireless', Sales: 'Dimas', Channel: 'Offline', Qty: 25, Pendapatan: 5500000, Profit: 1650000 },
    { ID: 'TRX-03', Bulan: 'Jan', Wilayah: 'Bandung', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Sari', Channel: 'Online', Qty: 6, Pendapatan: 13200000, Profit: 2400000 },
    { ID: 'TRX-04', Bulan: 'Jan', Wilayah: 'Bandung', Kategori: 'Furnitur', Produk: 'Kursi Ergonomis', Sales: 'Rina', Channel: 'Offline', Qty: 5, Pendapatan: 12000000, Profit: 3000000 },
    { ID: 'TRX-05', Bulan: 'Jan', Wilayah: 'Surabaya', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Budi', Channel: 'Offline', Qty: 3, Pendapatan: 31500000, Profit: 5100000 },
    { ID: 'TRX-06', Bulan: 'Jan', Wilayah: 'Surabaya', Kategori: 'Aksesoris', Produk: 'Keyboard Mekanikal', Sales: 'Budi', Channel: 'Online', Qty: 15, Pendapatan: 9000000, Profit: 2700000 },
    { ID: 'TRX-07', Bulan: 'Jan', Wilayah: 'Medan', Kategori: 'Furnitur', Produk: 'Meja Minimalis', Sales: 'Dimas', Channel: 'Offline', Qty: 4, Pendapatan: 7400000, Profit: 1850000 },
    { ID: 'TRX-08', Bulan: 'Jan', Wilayah: 'Medan', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Sari', Channel: 'Online', Qty: 5, Pendapatan: 11000000, Profit: 1980000 },

    { ID: 'TRX-09', Bulan: 'Feb', Wilayah: 'Jakarta', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Rina', Channel: 'Online', Qty: 10, Pendapatan: 22000000, Profit: 4100000 },
    { ID: 'TRX-10', Bulan: 'Feb', Wilayah: 'Jakarta', Kategori: 'Furnitur', Produk: 'Kursi Ergonomis', Sales: 'Dimas', Channel: 'Online', Qty: 7, Pendapatan: 16800000, Profit: 4200000 },
    { ID: 'TRX-11', Bulan: 'Feb', Wilayah: 'Bandung', Kategori: 'Aksesoris', Produk: 'Mouse Wireless', Sales: 'Sari', Channel: 'Online', Qty: 30, Pendapatan: 6600000, Profit: 1980000 },
    { ID: 'TRX-12', Bulan: 'Feb', Wilayah: 'Bandung', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Sari', Channel: 'Offline', Qty: 2, Pendapatan: 21000000, Profit: 3400000 },
    { ID: 'TRX-13', Bulan: 'Feb', Wilayah: 'Surabaya', Kategori: 'Furnitur', Produk: 'Meja Minimalis', Sales: 'Budi', Channel: 'Offline', Qty: 6, Pendapatan: 11100000, Profit: 2800000 },
    { ID: 'TRX-14', Bulan: 'Feb', Wilayah: 'Surabaya', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Rina', Channel: 'Online', Qty: 8, Pendapatan: 17600000, Profit: 3150000 },
    { ID: 'TRX-15', Bulan: 'Feb', Wilayah: 'Medan', Kategori: 'Aksesoris', Produk: 'Keyboard Mekanikal', Sales: 'Dimas', Channel: 'Online', Qty: 12, Pendapatan: 7200000, Profit: 2160000 },
    { ID: 'TRX-16', Bulan: 'Feb', Wilayah: 'Medan', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Budi', Channel: 'Offline', Qty: 2, Pendapatan: 21000000, Profit: 3400000 },

    { ID: 'TRX-17', Bulan: 'Mar', Wilayah: 'Jakarta', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Rina', Channel: 'Online', Qty: 5, Pendapatan: 52500000, Profit: 8500000 },
    { ID: 'TRX-18', Bulan: 'Mar', Wilayah: 'Jakarta', Kategori: 'Aksesoris', Produk: 'Keyboard Mekanikal', Sales: 'Dimas', Channel: 'Online', Qty: 20, Pendapatan: 12000000, Profit: 3600000 },
    { ID: 'TRX-19', Bulan: 'Mar', Wilayah: 'Bandung', Kategori: 'Furnitur', Produk: 'Meja Minimalis', Sales: 'Sari', Channel: 'Offline', Qty: 8, Pendapatan: 14800000, Profit: 3700000 },
    { ID: 'TRX-20', Bulan: 'Mar', Wilayah: 'Bandung', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Rina', Channel: 'Online', Qty: 7, Pendapatan: 15400000, Profit: 2770000 },
    { ID: 'TRX-21', Bulan: 'Mar', Wilayah: 'Surabaya', Kategori: 'Elektronik', Produk: 'Laptop Pro 14', Sales: 'Budi', Channel: 'Online', Qty: 4, Pendapatan: 42000000, Profit: 6800000 },
    { ID: 'TRX-22', Bulan: 'Mar', Wilayah: 'Surabaya', Kategori: 'Aksesoris', Produk: 'Mouse Wireless', Sales: 'Budi', Channel: 'Offline', Qty: 35, Pendapatan: 7700000, Profit: 2310000 },
    { ID: 'TRX-23', Bulan: 'Mar', Wilayah: 'Medan', Kategori: 'Furnitur', Produk: 'Kursi Ergonomis', Sales: 'Dimas', Channel: 'Online', Qty: 5, Pendapatan: 12000000, Profit: 3000000 },
    { ID: 'TRX-24', Bulan: 'Mar', Wilayah: 'Medan', Kategori: 'Elektronik', Produk: 'Monitor 24"', Sales: 'Sari', Channel: 'Offline', Qty: 6, Pendapatan: 13200000, Profit: 2380000 }
  ],

  /* ------------------------------------------------------------------------
     5. Tantangan Menulis Rumus Langsung (Practice Lab)
     ------------------------------------------------------------------------ */
  challenges: [
    {
      id: 1,
      badge: 'VLOOKUP Exact',
      title: 'Cari Harga Produk dari Tabel Katalog',
      prompt: 'Sel F2 berisi kode produk "PRD-004". Tulis rumus VLOOKUP di sel G2 untuk mengambil Harga Satuan (kolom ke-4) dari tabel A2:D5 secara persis (FALSE / 0).',
      hint: 'Gunakan format: =VLOOKUP(F2{SEP} A2:D5{SEP} 4{SEP} FALSE) — boleh juga memakai $A$2:$D$5 atau angka 0.',
      tableHeaders: ['Kode', 'Produk', 'Kategori', 'Harga'],
      tableRows: [
        ['PRD-001', 'Laptop Ultra', 'Elektronik', '11500000'],
        ['PRD-002', 'Mouse Pro', 'Aksesoris', '245000'],
        ['PRD-003', 'Monitor 24"', 'Elektronik', '2150000'],
        ['PRD-004', 'Headset NC', 'Audio', '1350000']
      ],
      targetCell: 'G2',
      lookupBox: { cell: 'F2', label: 'Kode dicari', value: 'PRD-004' },
      expectedDisplay: 'Rp 1.350.000',
      sampleAnswer: '=VLOOKUP(F2{SEP} $A$2:$D$5{SEP} 4{SEP} FALSE)',
      validate: (normalized) => {
        // normalized has uppercase, spaces stripped, ; converted to ,
        const re = /^=VLOOKUP\((F2|"PRD-004"),\$?A\$?2:\$?D\$?5,4,(FALSE|0)\)$/;
        return re.test(normalized);
      }
    },
    {
      id: 2,
      badge: 'VLOOKUP Approx',
      title: 'Tentukan Grade Nilai Ujian',
      prompt: 'Sel F2 berisi nilai ujian 82. Tulis rumus VLOOKUP untuk mengambil Grade (kolom ke-2) dari tabel konversi A2:C5 menggunakan pencarian rentang/mendekati (TRUE / 1).',
      hint: 'Karena nilai 82 tidak ada persis di kolom A, gunakan TRUE atau 1 di argumen ke-4: =VLOOKUP(F2{SEP} A2:C5{SEP} 2{SEP} TRUE)',
      tableHeaders: ['Min Nilai', 'Grade', 'Predikat'],
      tableRows: [
        ['0', 'D', 'Kurang'],
        ['65', 'C', 'Cukup'],
        ['78', 'B', 'Baik'],
        ['88', 'A', 'Sangat Baik']
      ],
      targetCell: 'G2',
      lookupBox: { cell: 'F2', label: 'Nilai Siswa', value: '82' },
      expectedDisplay: 'B',
      sampleAnswer: '=VLOOKUP(F2{SEP} $A$2:$C$5{SEP} 2{SEP} TRUE)',
      validate: (normalized) => {
        const re = /^=VLOOKUP\((F2|82),\$?A\$?2:\$?C\$?5,2,(TRUE|1)\)$/;
        const reDefault = /^=VLOOKUP\((F2|82),\$?A\$?2:\$?C\$?5,2\)$/;
        return re.test(normalized) || reDefault.test(normalized);
      }
    },
    {
      id: 3,
      badge: 'HLOOKUP Exact',
      title: 'Ambil Bonus Komisi dari Tabel Horizontal',
      prompt: 'Tabel komisi disusun mendatar di range B1:E3 (Baris 1: Bulan, Baris 2: Target, Baris 3: Bonus %). Sel B5 berisi "Mar". Tulis rumus HLOOKUP untuk mengambil Bonus % (baris ke-3) secara persis!',
      hint: 'Format: =HLOOKUP(B5{SEP} B1:E3{SEP} 3{SEP} FALSE)',
      isHorizontal: true,
      hHeaders: ['Field \\ Kolom', 'Jan', 'Feb', 'Mar', 'Apr'],
      hRows: [
        ['Target (Juta)', '120', '135', '150', '145'],
        ['Bonus (%)', '3%', '3.5%', '4%', '4%']
      ],
      targetCell: 'C5',
      lookupBox: { cell: 'B5', label: 'Bulan', value: 'Mar' },
      expectedDisplay: '4%',
      sampleAnswer: '=HLOOKUP(B5{SEP} $B$1:$E$3{SEP} 3{SEP} FALSE)',
      validate: (normalized) => {
        const re = /^=HLOOKUP\((B5|"MAR"),\$?B\$?1:\$?E\$?3,3,(FALSE|0)\)$/;
        return re.test(normalized);
      }
    },
    {
      id: 4,
      badge: 'SUMIF',
      title: 'Jumlahkan Penjualan Khusus Kategori Elektronik',
      prompt: 'Hitung total Harga (kolom C2:C5) HANYA untuk baris yang kategorinya "Elektronik" (kolom B2:B5) menggunakan fungsi SUMIF.',
      hint: 'Format SUMIF: =SUMIF(range_kriteria{SEP} "kriteria"{SEP} sum_range) → =SUMIF(B2:B5{SEP} "Elektronik"{SEP} C2:C5)',
      tableHeaders: ['Produk', 'Kategori', 'Penjualan'],
      tableRows: [
        ['Laptop', 'Elektronik', '10000000'],
        ['Mouse', 'Aksesoris', '500000'],
        ['Monitor', 'Elektronik', '3000000'],
        ['Kursi', 'Furnitur', '2000000']
      ],
      targetCell: 'D2',
      lookupBox: { cell: 'Kriteria', label: 'Filter', value: '"Elektronik"' },
      expectedDisplay: 'Rp 13.000.000',
      sampleAnswer: '=SUMIF(B2:B5{SEP} "Elektronik"{SEP} C2:C5)',
      validate: (normalized) => {
        const re = /^=SUMIF\(\$?B\$?2:\$?B\$?5,"ELEKTRONIK",\$?C\$?2:\$?C\$?5\)$/;
        return re.test(normalized);
      }
    },
    {
      id: 5,
      badge: 'IFERROR + VLOOKUP',
      title: 'Amankan VLOOKUP dari Error #N/A',
      prompt: 'Sel F2 berisi kode "PRD-999" yang belum terdaftar di tabel A2:D5. Bungkus VLOOKUP Anda dengan IFERROR agar menampilkan teks "Tidak Ada" jika kode tidak ditemukan.',
      hint: 'Format: =IFERROR(VLOOKUP(F2{SEP} A2:D5{SEP} 2{SEP} FALSE){SEP} "Tidak Ada")',
      tableHeaders: ['Kode', 'Produk', 'Kategori', 'Harga'],
      tableRows: [
        ['PRD-001', 'Laptop Ultra', 'Elektronik', '11500000'],
        ['PRD-002', 'Mouse Pro', 'Aksesoris', '245000'],
        ['PRD-003', 'Monitor 24"', 'Elektronik', '2150000'],
        ['PRD-004', 'Headset NC', 'Audio', '1350000']
      ],
      targetCell: 'G2',
      lookupBox: { cell: 'F2', label: 'Kode dicari', value: 'PRD-999' },
      expectedDisplay: 'Tidak Ada',
      sampleAnswer: '=IFERROR(VLOOKUP(F2{SEP} $A$2:$D$5{SEP} 2{SEP} FALSE){SEP} "Tidak Ada")',
      validate: (normalized) => {
        const re = /^=IFERROR\(VLOOKUP\((F2|"PRD-999"),\$?A\$?2:\$?D\$?5,[2-4],(FALSE|0)\),"TIDAKADA"\)$/;
        return re.test(normalized);
      }
    }
  ],

  /* ------------------------------------------------------------------------
     6. Kuis Pemahaman Konseptual
     ------------------------------------------------------------------------ */
  quizQuestions: [
    {
      q: 'Syarat paling krusial saat menggunakan VLOOKUP agar pencarian berhasil adalah...',
      options: [
        'Kolom nilai kunci (lookup_value) harus berada di kolom paling kiri dari table_array',
        'Semua angka dalam tabel harus diubah menjadi format teks terlebih dahulu',
        'Tabel referensi harus selalu disusun secara mendatar (horizontal)',
        'Argumen keempat harus selalu diisi TRUE agar lebih cepat'
      ],
      correct: 0,
      explain: 'VLOOKUP hanya bisa mencari nilai kunci di kolom pertama (paling kiri) pada area table_array, lalu mengambil hasil di sebelah kanannya.'
    },
    {
      q: 'Kapan kita harus menggunakan HLOOKUP alih-alih VLOOKUP?',
      options: [
        'Saat jumlah baris data lebih dari 1.000 baris',
        'Saat tabel referensi memiliki header/nilai kunci yang tersusun mendatar di baris paling atas',
        'Saat kita ingin menghitung rata-rata penjualan per cabang',
        'Saat data mengandung error #N/A'
      ],
      correct: 1,
      explain: 'H pada HLOOKUP berarti Horizontal. Gunakan HLOOKUP ketika nilai yang dicari berada di baris pertama tabel yang memanjang ke kanan.'
    },
    {
      q: 'Jika rumus =VLOOKUP("PRD-001", A2:D7, 5, FALSE) dijalankan pada tabel 4 kolom (A sampai D), error apa yang muncul?',
      options: [
        '#DIV/0!',
        '#NAME?',
        '#REF!',
        '#NUM!'
      ],
      correct: 2,
      explain: 'Error #REF! muncul karena col_index_num (5) melebihi jumlah kolom yang ada di table_array A2:D7 (hanya 4 kolom).'
    },
    {
      q: 'Mengapa sangat disarankan mengunci table_array dengan tanda $ (misalnya $A$2:$D$7 atau tombol F4) pada VLOOKUP?',
      options: [
        'Supaya angka otomatis berubah menjadi mata uang Dollar',
        'Supaya rentang tabel referensi tidak bergeser turun saat rumus disalin (copy/drag) ke baris bawah',
        'Supaya Excel mengaktifkan fitur Pivot Table otomatis',
        'Supaya pencarian menjadi tidak peka terhadap huruf besar/kecil'
      ],
      correct: 1,
      explain: 'Referensi absolut ($A$2:$D$7) mengunci alamat tabel agar tetap menunjuk area yang sama ketika rumus ditarik ke bawah.'
    },
    {
      q: 'Di dalam Pivot Table, area mana yang digunakan untuk menempatkan kolom angka (seperti Pendapatan atau Qty) agar otomatis dijumlahkan/dirata-ratakan?',
      options: [
        'Filters',
        'Rows',
        'Columns',
        'Values'
      ],
      correct: 3,
      explain: 'Area Values (Nilai) khusus menangani perhitungan agregasi seperti SUM, AVERAGE, COUNT, MAX, dan MIN.'
    },
    {
      q: 'Apa yang harus dilakukan di Excel asli setelah Anda menambahkan transaksi baru ke tabel data mentah agar Pivot Table ikut terbarui?',
      options: [
        'Menghapus Pivot Table lalu membuatnya ulang dari awal',
        'Klik kanan pada Pivot Table lalu pilih Refresh (atau Alt + F5)',
        'Mengubah semua rumus menjadi HLOOKUP',
        'Menutup dan menginstal ulang Microsoft Excel'
      ],
      correct: 1,
      explain: 'Pivot Table menggunakan Pivot Cache sehingga tidak otomatis berubah saat data sumber diedit—cukup klik kanan → Refresh (dan pastikan sumber berupa Excel Table agar baris baru ikut terbaca).'
    }
  ]
};
