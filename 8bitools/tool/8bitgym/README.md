# 8BitGym

Aplikasi web untuk mencatat latihan, rutinitas, rekor pribadi, dan ukuran tubuh. Aplikasi menyimpan data di localStorage dengan kunci ironlog_state_v1. Pengguna bisa mencadangkan data ke berkas JSON atau Cloud Firestore.

## Menjalankan aplikasi

Sajikan folder tool/8bitgym/ dengan server statis di localhost. Contohnya, jalankan `npx serve .` dari folder ini. Buka alamat yang ditampilkan. Untuk publikasi, pertahankan struktur folder beserta manifest, ikon, skrip, stylesheet, dan sw.js di hosting HTTPS seperti GitHub Pages. File training.js harus ikut terbit.

Service worker menyimpan berkas inti termasuk katalog bawaan. Login Google, sinkronisasi, font eksternal, dan tautan foto sumber memerlukan jaringan. Katalog, panduan teks, dan mesin 3D tersedia setelah cache awal selesai.

## Katalog dan demonstrasi

- [Daftar status tiap latihan](MOTION-AUDIT.md) mencakup 1.135 latihan. `exercise-map.js` memetakan 510 ID lama secara eksplisit. `exercise-library.js` menyimpan data JSON [free-exercise-db](https://github.com/yuhonas/free-exercise-db#license--attribution) (Unlicense), termasuk 625 latihan tambahan. Foto sumber hanya ditautkan karena lisensinya terpisah.
- Pilih Latihan lalu aktifkan **Dengan ilustrasi 3D**. Sebanyak 160 latihan menggunakan model atlet dan telah ditinjau melalui cuplikan pose. Impor lama dengan ID `fdb-Seated_Dumbbell_Press` memakai animasi Seated Dumbbell Shoulder Press. Kontrol **Sorot otot** menandai otot utama dengan warna merah muda dan pendukung dengan kuning. Mode pengurangan gerak membuka gambar posisi terlebih dahulu. Pola baru atau pemetaan yang berubah perlu ditinjau kembali. Peninjauan visual belum mencakup validasi teknik oleh pelatih. Sisanya menampilkan informasi otot tanpa menebak animasi dari nama.
- `exercise-cues.js` memuat 433 kiat dalam bahasa Indonesia dan Inggris. Langkah dari sumber tersedia dalam bahasa Inggris. Iron Cross versi dumbbell belum memiliki petunjuk teks.
- Tab Foto / Video menyimpan hingga dua foto atau satu video MP4/WebM per latihan di IndexedDB pada browser ini. Media tidak masuk sinkronisasi atau ekspor. Menghapus data situs akan menghapus media.
- Untuk meninjau pose, buka `tests/motions.html` dari server lokal dan pilih **Render WebGL**. Periksa dua fase tiap latihan di semua halaman. Saat menambah gerakan, perbarui pemetaan ID, cakupan pengujian, dan daftar status.

## Alur latihan

- Beranda melanjutkan sesi aktif atau menawarkan rutinitas selanjutnya dalam folder terakhir. Gunakan Pilih rutinitas untuk mengganti urutan atau Latihan bebas untuk sesi tanpa template.
- Ketuk kolom set untuk memilih baris. Tombol −2.5 dan +2.5 mengikuti satuan tampilan. Salin PREV mengambil set kerja bernomor sama dari sesi terakhir yang memuat gerakan itu. Pemanasan tidak masuk urutan PREV.
- Usulan set kerja memakai riwayat terakhir. Bila semua set sudah mencapai batas atas rentang repetisi pada beban yang sama dan jumlah set terpenuhi, usulan berubah 2,5 kg dan repetisi kembali ke batas bawah. Untuk latihan berbantuan, bantuan dikurangi. Tanpa rentang khusus, aplikasi memakai 8–12. Usulan tidak mengubah input secara otomatis.
- Centang set yang sudah selesai. Entri berbeban memerlukan beban dan repetisi bulat positif. Beban tambahan atau bantuan boleh nol jika diisi eksplisit. Kardio jarak memerlukan jarak dan waktu. Saat selesai, hanya set yang dicentang dan valid yang disimpan.
- Detail membandingkan sesi dengan rutinitas yang sama, atau kumpulan gerakan yang sama untuk latihan bebas. Tombol Bagikan kartu memakai menu berbagi perangkat jika didukung. Unduh PNG membuat gambar 1080 × 1920 tanpa catatan, email, atau ukuran tubuh.
- Riwayat menampilkan kalender berdasarkan jumlah set harian. Pilih tanggal untuk menyaring sesi. Peta otot menunjukkan jam sejak latihan terakhir yang melibatkan otot utama atau pendukung. Warna menunjukkan waktu, bukan penilaian kesiapan fisik.

## XP dan lencana

Setiap sesi bernilai 50 XP ditambah 5 XP per set dan 20 XP per PR. Tiga sesi dalam seminggu mendapat tambahan 100 XP satu kali. Minggu dimulai Senin waktu lokal. Setiap 300 XP meningkatkan level. Avatar dan peringkat berubah pada level 4, 7, dan 10. XP, rekor, dan lencana dihitung ulang dari riwayat saat sesi diedit, dihapus, atau dipulihkan.

## Format dan migrasi

Beban, berat badan, dan volume disimpan dalam kg. Angka pada layar dibulatkan hingga dua desimal. Penanda massUnit bernilai kg di akar data lokal dan JSON, serta di dalam settings pada Firestore. Backup lama tanpa penanda mengikuti settings.unit, dengan nilai bawaan kg. Riwayat lama yang mencampur satuan perlu diperiksa manual. Simpan salinan lama sebelum migrasi dan perbarui semua perangkat sebelum sinkronisasi.

## Cadangan Firebase opsional

1. Siapkan proyek Firebase dengan Google sebagai penyedia Authentication. Tambahkan domain hosting ke daftar domain yang diizinkan.
2. Aktifkan Cloud Firestore. Tinjau dan terapkan firestore.rules pada proyek tujuan. Konfigurasi aplikasi web berada di firebase-config.js melalui window.EIGHTBIT_FIREBASE_CONFIG.
3. Dari Pengaturan, pilih login dan simpan untuk mengunggah, atau login dan pulihkan untuk mengambil cadangan. Pilih arah dengan hati-hati karena operasi ini menimpa data tujuan. Tidak ada penggabungan otomatis antarperangkat.
4. firebase-sync.js menyimpan satu dokumen per pengguna di users/{uid}. Sesi aktif tetap lokal. Aplikasi mencoba mengunggah sesi selesai dan ukuran tubuh baru bila pengguna sudah masuk.

## Pemeriksaan

Jalankan `node --test tests/*.test.js` dari folder ini. Uji mencakup validasi, satuan, rotasi, usulan target, XP, dan pembersihan cache. Untuk pemeriksaan browser, simpan 50 kg × 8 dan 52,5 kg × 8 di dua sesi dengan rutinitas sama. Selisih volume seharusnya +20 kg. Ganti ke lbs lalu muat ulang dan periksa set kedua tampil sebagai 115,74 lbs × 8.
