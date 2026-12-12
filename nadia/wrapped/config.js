/**
 * ============================================================
 *  KONFIGURASI BIRTHDAY WRAPPED
 *  Edit bagian di bawah ini untuk menyesuaikan nama, ucapan,
 *  statistik, daftar Top 5, dan video artis favorit temanmu!
 * ============================================================
 */

window.WRAPPED_CONFIG = {
  // Info dasar
  year: "2026",
  friendName: "Nadia Prameswari", // Ganti dengan nama panggilan temanmu
  age: 23, // Ulang tahun ke berapa
  birthDate: "2003-12-12T00:00:00+08:00", // Tanggal lahir untuk hitung hari & detik live
  senderName: "Sapta", // Namamu / nama pengirim

  // Durasi otomatis tiap slide dalam milidetik (Slide video artis tidak auto-skip)
  slideDurationMs: 6500,

  // Slide 1: Cover
  cover: {
    titleTop: "BIRTHDAY",
    titleBottom: "WRAPPED",
    subtitle: "udah tua ya, tua dikit gapapa lah",
    ctaText: "Mulai Wrapped",
  },

  // Slide 2: Teaser Kinetic Typography
  teaser: {
    eyebrow: "SEBENTAR...",
    lines: [
      "365 hari lagi",
      "sudah kamu lewati.",
      "Dan jujur aja...",
      "kamu makin keren.",
    ],
    footer: "Siap lihat highlight tahunmu?",
  },

  // Slide 3: Live Age Counter (Dihitung otomatis dari birthDate)
  stats: {
    eyebrow: "SEJAK 12 DESEMBER 2003",
    headline: "Sampai detik ini, udah kamu lewatin...",
    daysUnit: "hari",
    liveLabel: "detik hidup — dan terus jalan",
    footer: "Semoga ribuan hari ke depan masih ada ya nad.",
  },

  // Slide 4: Top 5 (Khas Spotify Wrapped)
  topList: {
    eyebrow: "TOP 5 HAL TENTANG KAMU",
    headline: "Yang paling bikin kamu beda dari yang lain",
    items: [
      {
        title: "Stecu",
        subtitle: "Stecu jir",
        emoji: "😎",
        color: "#b1a10f",
      },
      {
        title: "Marah",
        subtitle: "Suka Marah Marah",
        emoji: "💢",
        color: "#ff0000",
      },
      {
        title: "Misterius",
        subtitle: "Hantu",
        emoji: "👻",
        color: "#796c6f",
      },
      {
        title: "Iblis",
        subtitle: "Lorem ipsum",
        emoji: "👹",
        color: "#FF8A00",
      },
      {
        title: "Biar 5 aja",
        subtitle: "Udah terlanjur bikin layout gini. males edit",
        emoji: "💔",
        color: "#7B61FF",
      },
    ],
  },

  // Slide 5: Galeri Foto / Momen (Urut 1 - 8 + 6.heic sesuai folder assets/Foto)
  photos: {
    eyebrow: "KILAS BALIK FOTO",
    headline: "Dari dulu sampai sekarang, tetap keren.",
    hint: "Tap foto untuk geser manual",
    items: [
      { src: "assets/photos/1.jpg", caption: "Nadia Side eyes" },
      { src: "assets/photos/2.jpg", caption: "Nadia Mangap" },
      { src: "assets/photos/3.jpg", caption: "Nadia Pose Coach " },
      { src: "assets/photos/4.jpg", caption: "Nadia Eskrim" },
      { src: "assets/photos/5.jpg", caption: "Nadia PKKMB wkwkwk" },
      { src: "assets/photos/6.jpg", caption: "Nadia Cinta FTK" },
      { src: "assets/photos/6b.jpg", caption: "Proffesor Nadia" },
      { src: "assets/photos/7.jpg", caption: "Prabowo Gibran Teddy" },
      { src: "assets/photos/8.jpg", caption: "Selamat Sempro" },
    ],
  },

  // Slide 7: Interaktif Tiup Lilin 23
  wish: {
    eyebrow: "MAKE A WISH",
    headline: "Bikin satu harapan, lalu tap lilinnya.",
    afterHeadline: "Wish terkirim! Semoga semua yang baik kejadian di umur 23 ✨",
    hint: "Tap lilin 23 untuk meniup",
    blownHint: "Tap lagi kalau mau nyalain ulang",
    nextButton: "Lanjut ke Pesan Spesial →",
  },

  // Slide 7: Ucapan Spesial
  message: {
    eyebrow: "PESAN SPESIAL",
    headline: "Happy Birthday!",
    paragraphs: [
      "Selamat ulang tahun! Semoga di usia yang ke 23 ini kak Nadia mendapat keberuntungan yang luar biasa.",
      "Terima kasih sudah jadi teman yang baik, sehat selalu sukses selalu!",
    ],
    signaturePrefix: "Dengan penuh doa baik,",
    confettiButton: "Tiup Lilin & Rayakan 🎉",
  },

  // Slide 9: Video Ucapan Artis Favorit (Fitur Khas Spotify Wrapped!)
  artistVideo: {
    eyebrow: "TUNGGU DULU...",
    badge: "PESAN DARI ARTIS #1 KAMU",
    artistName: "Prof Ir. Sapta", // Ganti dengan nama artis favorit temanmu
    artistTag: "Top Artist • Verified",
    // File video di folder assets/Video/
    videoSrc: "assets/Video/20261212_175950.mp4",
    // Foto profil artis di folder assets/
    artistAvatar: "assets/artist-avatar.jpg",
    caption: "Ada ucapan ulang tahun spesial langsung buat kamu!",
  },

  // Slide 9: Summary Card (Bisa ganti warna ala Spotify Wrapped)
  summary: {
    eyebrow: "BIRTHDAY WRAPPED",
    topArtistLabel: "Ucapan Spesial Dari",
    daysLabel: "Total Hari Hidup",
    ageLabel: "Level Baru",
    footerTag: "HAPPY BIRTHDAY",
  },

  // Audio per slide (Potongan reff dari folder assets/Audio -> assets/audio-clips/)
  audio: {
    volume: 0.45,
    tracks: {
      "365": {
        title: "365 — Charli xcx",
        src: "assets/audio-clips/365-reff.mp3",
      },
      crazy: {
        title: "CRAZY — LE SSERAFIM",
        src: "assets/audio-clips/crazy-reff.mp3",
      },
      illegal: {
        title: "Illegal — PinkPantheress",
        src: "assets/audio-clips/illegal-reff.mp3",
      },
      vbs: {
        title: "Vacation Bible School",
        src: "assets/audio-clips/vbs-reff.mp3",
      },
    },
    // Pemetaan lagu untuk setiap slide (berdasarkan data-theme slide)
    slideMap: {
      cover: "365",
      teaser: "365",
      stats: "crazy",
      toplist: "crazy",
      photos: "illegal",
      wish: "vbs",
      message: "vbs",
      artist: "365",
      summary: "365",
    },
  },
};
