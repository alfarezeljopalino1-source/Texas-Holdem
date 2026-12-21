import { ref } from 'vue';

const locale = ref('id');
const isEn = ref(false);

if (typeof document !== 'undefined') {
  document.documentElement.lang = 'id';
}

const messages = {
  nav: {
    home: 'Beranda',
    explore: 'Peta Rute',
    packages: 'Paket Wisata',
    partner: 'Mitra UMKM',
    admin: 'Konsol Admin',
    save: 'Simpan',
    myTickets: 'Tiket Saya',
    bookNow: 'Pesan Paket',
    bookNowShort: 'Pesan',
    login: 'Masuk',
    loginPortal: 'Masuk / Portal Akun',
    partnerPortal: 'Portal Mitra & Pengelola',
    logout: 'Keluar',
    passport: 'Paspor Saya',
    partnerHub: 'Portal Mitra',
    adminConsole: 'Konsol Admin',
    brandSub: 'Atlas Wisata Yogyakarta'
  },
  hero: {
    regency: 'Kabupaten / Kota',
    allRegencies: 'Seluruh 5 Wilayah DIY',
    duration: 'Durasi Paket',
    allDurations: 'Semua Durasi',
    vibeTime: 'Durasi Paket',
    allVibeTime: 'Semua Durasi',
    budget: 'Tier Budget Paket',
    allBudget: 'Semua Tier Harga',
    free: 'Gratis (Rp0)',
    hemat: 'Hemat',
    menengah: 'Menengah',
    eksklusif: 'Eksklusif',
    exploreCta: 'Cari Paket'
  },
  statement: {
    titleLead: 'Satu jalur tenang melintasi lima wilayah,',
    titleAccent: 'dikemas rapi dalam paket perjalanan.',
    desc: 'Kami tidak menjual tiket 1 wisata satuan—setiap paket berisi beberapa destinasi searah dengan mitra UMKM di tiap pemberhentian, plus 1 E-Kupon yang bebas ditukar sekali di salah satu UMKM pilihan Anda.',
    cta: 'Lihat Semua Paket Perjalanan'
  },
  home: {
    featuredTitle: 'Destinasi Unggulan Lintas Wilayah',
    featuredDesc: 'Pilihan titik terbaik di Kota Yogyakarta, Sleman, Bantul, Gunungkidul, dan Kulon Progo lengkap dengan status buka otomatis dan mitra UMKM sekitar.',
    viewAllDest: 'Lihat Semua Destinasi',
    corridorTitle: 'Rute & Paket Wisata Yogyakarta',
    corridorDesc: 'Setiap rute merangkai pemberhentian searah lengkap dengan kalkulator biaya paket dan E-Kupon makan mitra UMKM sekitar.',
    openCalcCta: 'Buka Kalkulator & Reservasi',
    choosePaketCta: 'Pilih Paket Ini',
    workflowTitle: 'Cara Kerja Paket Multi-Wisata & Voucher 1× Pakai',
    workflowDesc: 'Setiap paket mengunjungi beberapa tempat wisata sekaligus. Di tiap pemberhentian tersedia warung UMKM mitra, dan 1 voucher Anda bebas ditukar sekali di lokasi mana pun selama perjalanan.',
    step1Title: 'Pilih Paket Multi-Wisata',
    step1Desc: 'Tidak ada tiket 1 wisata satuan—setiap paket merangkai beberapa destinasi searah dari pagi sampai sunset dalam satu perjalanan.',
    step2Title: 'Pesan & Terima 1 E-Kupon',
    step2Desc: 'Masuk akun, atur peserta dan pemandu opsional, lalu terbitkan QR Pass beserta 1 kode voucher diskon UMKM.',
    step3Title: 'Singgah di UMKM Tiap Wisata',
    step3Desc: 'Setiap tempat wisata pemberhentian memiliki mitra UMKM terverifikasi—Anda bebas memilih ingin menukarkan voucher di pemberhentian mana.',
    step4Title: 'Tukar Sekali, Lalu Nonaktif',
    step4Desc: 'Voucher hanya berlaku 1 kali selama perjalanan paket. Setelah discan/diverifikasi di satu UMKM, kode otomatis tidak bisa dipakai lagi.',
    regionStripLabel: 'JELAJAH PAKET WISATA PER WILAYAH:',
    directoryLink: 'Lihat Direktori Usaha',
    umkmTitle: 'Warung, Perajin & Oleh-Oleh Asli Warga',
    umkmDesc: 'Dukung langsung pelaku usaha lokal di sekitar objek wisata dengan potongan E-Kupon langsung di lokasi.',
    registerUmkmCta: 'Daftarkan Gerai UMKM Anda',
    guidesTitle: 'Pemandu Lokal Spesialis Koridor',
    guidesDesc: 'Temukan pemandu berpengalaman sesuai wilayah perjalanan Anda dengan koneksi WhatsApp langsung.',
    viewGuidesCta: 'Lihat Semua Pemandu',
    destinationsCountLabel: 'Destinasi'
  },
  explore: {
    title: 'Peta Rute Paket Wisata Yogyakarta',
    searchPlaceholder: 'Cari paket, rute, atau destinasi di dalam paket...',
    allRegencies: 'Semua Kabupaten (5 DIY)',
    allVibes: 'Semua Vibe',
    allTimes: 'Semua Waktu Terbaik',
    allBudgets: 'Semua Budget',
    budgetFree: 'Gratis (Rp0)',
    budgetHemat: 'Hemat (≤ Rp20rb)',
    budgetMid: 'Menengah (21–50rb)',
    budgetExclusive: 'Eksklusif (> Rp50rb)',
    reset: 'Reset',
    corridorOverlayLabel: 'GARIS KORIDOR PETA:',
    allPoints: 'Semua Titik',
    emptyWisataTitle: 'Tidak ada destinasi yang cocok',
    emptyWisataDesc: 'Coba longgarkan filter kabupaten, vibe, atau waktu terbaik Anda.',
    showAllWisata: 'Tampilkan Semua Destinasi',
    emptyUmkmTitle: 'Belum ada mitra UMKM sesuai filter',
    resetFilter: 'Reset Filter'
  },
  dest: {
    backToDirectory: 'Kembali ke Peta Rute',
    backToExplore: 'Kembali ke Eksplorasi',
    notFound: 'Destinasi tidak ditemukan.',
    savedBtn: 'Tersimpan di Wishlist',
    saveBtn: 'Simpan Destinasi',
    bestTime: 'Waktu Terbaik',
    ticketPrice: 'Harga Tiket Masuk',
    openingHours: 'Jam Operasional',
    regionCorridor: 'Wilayah & Koridor',
    fromCenter: 'Estimasi dari Tugu Jogja',
    aboutPrefix: 'Tentang',
    addressLabel: 'Alamat',
    connectedPackages: 'Paket Koridor Terhubung',
    calcAndBook: 'Hitung Budget & Pesan',
    mapCaptionPrefix: 'Pin hijau menandai titik destinasi utama dan pin terakota menunjukkan',
    mapCaptionSuffix: 'gerai UMKM terverifikasi di sekitar lokasi.',
    umkmSectionPrefix: 'Singgah & Jajan di Sekitar',
    umkmSectionDesc:
      'Semua gerai di bawah ini dilengkapi estimasi menit jalan kaki, menu andalan, kode e-kupon diskon (diklaim langsung lewat paket wisata), serta tautan Google Maps.',
    guidesTitle: 'Pemandu Lokal Spesialis Wilayah Ini',
    guidesDescPrefix: 'Sistem mencocokkan pemandu lokal berdasarkan koridor',
    guidesDescSuffix: 'Klik tombol WhatsApp untuk mengirim pesan otomatis.'
  },
  paket: {
    title: 'Pilihan Paket Wisata, Kalkulator Biaya & Travel Pass',
    desc: 'Tersedia pilihan rute satu hari penuh maupun setengah hari (Half-Day) yang mencakup destinasi ikonik Yogyakarta, lengkap dengan E-Kupon makan UMKM di dalam paket.',
    all: 'Semua',
    halfDay: 'Setengah Hari',
    fullDay: '1 Hari Penuh',
    hemat: 'Hemat',
    menengah: 'Menengah',
    eksklusif: 'Eksklusif',
    allDurations: 'Semua Durasi',
    allRegencies: 'Semua Wilayah',
    viewCards: 'Tampilan Kartu',
    viewCompare: 'Bandingkan Tabel',
    sortCurated: 'Urutan Kurasi',
    sortLowest: 'Harga Terendah',
    sortDiscount: 'Diskon Terbesar',
    step1Title: 'Filter & Pilih Paket',
    step2Title: 'Tinjau Rute & Kupon',
    step3Title: 'Hitung & Terbitkan Pass',
    includedLabel: 'Termasuk',
    excludedLabel: 'Belum termasuk',
    selectedActive: 'Sedang Dipilih',
    selectSimulate: 'Pilih & Hitung Budget',
    detailsToggle: 'Rincian Fasilitas & Kupon',
    itineraryTitle: 'Urutan Pemberhentian Rute',
    couponsIncludedTitle: 'Kupon Rumah Makan Nyata di Sekitar Wisata',
    participants: 'Jumlah Peserta',
    includeGuideLabel: 'Sertakan Pemandu Lokal',
    guideFlatNote: 'Tarif per sesi dibagi rata rombongan',
    ticketCoord: 'Tiket & Koordinasi Paket',
    guideFee: 'Pemandu Lokal',
    totalEst: 'Total Paket',
    perPersonNet: 'per orang (bayar langsung di lokasi)',
    issuePass: 'Terbitkan Travel Pass & E-Kupon',
    issuingPass: 'Menerbitkan Travel Pass...',
    noGatewayNote: 'Reservasi tanpa pembayaran daring. Tiket masuk dan transaksi UMKM dibayar langsung di lokasi.',
    guideSectionTitle: 'Pemandu Lokal untuk',
    allGuidesTitle: 'Seluruh Pemandu Lokal Yogyakarta',
    resetFilters: 'Reset Semua Filter',
    emptyTitle: 'Tidak ada paket yang cocok dengan filter ini',
    emptyDesc: 'Reset filter budget, durasi, atau wilayah untuk melihat semua pilihan rute.',
    colPackage: 'Paket Liburan',
    colRegion: 'Wilayah & Durasi',
    colStops: 'Rute Utama',
    colPrice: 'Harga / Org',
    colCoupon: 'Kupon UMKM',
    colAction: 'Aksi',
    chooseBtn: 'Pilih Paket',
    activeBtn: 'Aktif'
  },
  pass: {
    official: 'OFFICIAL TRAVEL PASS & E-KUPON',
    couponCode: 'KODE E-KUPON RESMI',
    orderer: 'Nama Pemesan',
    date: 'Tanggal Kunjungan',
    pax: 'Jumlah Peserta',
    totalLocation: 'Total Paket (Bayar di Lokasi)',
    includedGuide: 'Pemandu Lokal Terjadwal',
    routeOrder: 'URUTAN PEMBERHENTIAN RUTE',
    facilities: 'FASILITAS & HAK DISKON UMKM',
    instruction: '1 E-Kupon bebas ditukarkan di salah satu UMKM di pemberhentian paket ini. Hanya berlaku 1 kali pakai—setelah ditukar, kode otomatis tidak berlaku lagi.',
    printPdf: 'Cetak / Simpan PDF',
    copyCode: 'Salin Kode Kupon',
    copied: 'Tersalin!',
    saveCalendar: 'Simpan ke Kalender (.ics)',
    waConfirm: 'Konfirmasi WhatsApp',
    notes: 'Catatan'
  },
  mitra: {
    title: 'Gabung ke Jaringan Ring-1 Destinasi DIY',
    desc: 'Gratis tanpa komisi penjualan. Daftarkan usaha kuliner, kerajinan, oleh-oleh, fesyen, atau jasa wisata Anda agar tampil otomatis setelah disetujui Admin.',
    managePortalBtn: 'Kelola Gerai di Portal Mitra',
    formHeading: 'Informasi Usaha & Lokasi',
    previewHeading: 'Tampilan Kartu di Atlas Wisata',
    previewDesc: 'Kartu gerai Anda akan otomatis dilengkapi status buka WIB, estimasi jalan kaki, kode promo e-kupon paket, serta tombol Google Maps.',
    submitBtn: 'Ajukan Pendaftaran (Perlu Persetujuan Admin)',
    submittingBtn: 'Mengirim pengajuan...'
  },
  wishlist: {
    title: 'Destinasi Tersimpan',
    emptyTitle: 'Belum ada destinasi tersimpan',
    emptyDesc: 'Tekan ikon simpan pada kartu destinasi mana pun untuk menyusun daftar kunjungan Anda.',
    clearBtn: 'Kosongkan',
    packagesBtn: 'Lihat Paket Koridor'
  },
  umkmCard: {
    discountPrefix: 'Diskon',
    walkSuffix: 'mnt jalan kaki',
    signatureLabel: 'Andalan',
    promoLabel: 'Promo E-Kupon'
  },
  guideCard: {
    recommendedBadge: 'Rekomendasi Otomatis Koridor',
    ratePerSession: 'Tarif / Sesi',
    contactWa: 'Hubungi via WA'
  },
  footer: {
    tagline: 'Nikmati kemudahan merencanakan liburan di Yogyakarta bersama Texas Holdem Tour. Mulai dari paket wisata kurasi, pemandu lokal berlisensi, hingga kupon kuliner UMKM lokal dalam satu layanan.',
    addressTitle: 'Alamat Texas Holdem Tour',
    addressLines: 'Jl. Kaliurang KM 14,5, Umbulmartani, Kec. Ngemplak, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55584',
    contactHeading: 'Kontak Kami',
    whatsappLabel: 'WhatsApp',
    phoneLabel: 'Telepon',
    emailLabel: 'Email',
    servicesHeading: 'Layanan Kami',
    srv1: 'Paket Wisata 1 Hari',
    srv2: 'Paket Half-Day Ekspres',
    srv3: 'Pemandu Lokal Berlisensi',
    srv4: 'Peta Rute Paket',
    srv5: 'Kemitraan Gerai UMKM',
    navHeading: 'Navigasi',
    copyright: '© 2026 Texas Holdem Tour · Daerah Istimewa Yogyakarta. Seluruh hak cipta dilindungi.',
    attribution: 'Kemitraan Disperindagkop UKM DIY · Didukung Pemda DIY · Kelompok 8 Informatika UII'
  }
};

function t(path) {
  let cur = messages;
  for (const key of String(path).split('.')) {
    if (cur && Object.prototype.hasOwnProperty.call(cur, key)) {
      cur = cur[key];
    } else {
      return path;
    }
  }
  return cur;
}

function localizeBookingStatus(status) {
  const s = String(status || 'confirmed').toLowerCase();
  if (s === 'pending') return 'menunggu';
  if (s === 'confirmed') return 'terkonfirmasi';
  if (s === 'selesai') return 'selesai';
  return status;
}

function localizeDurationType(durasiTipe) {
  return durasiTipe === 'half-day' ? messages.paket.halfDay : messages.paket.fullDay;
}

function localizeTier(tier) {
  const s = String(tier || '').toLowerCase();
  if (s === 'hemat') return 'Hemat';
  if (s === 'menengah') return 'Menengah';
  if (s === 'eksklusif') return 'Eksklusif';
  return tier;
}

const sameValue = (v) => v;

export function useI18n() {
  return {
    locale,
    isEn,
    t,
    localizeTier,
    localizeDurationType,
    localizeSlot: sameValue,
    localizeVibe: sameValue,
    localizeBestTime: sameValue,
    localizeUmkmCategory: sameValue,
    localizeBookingStatus,
    localizeLanguages: sameValue,
    localizeRegion: sameValue,
    localizeDestination: sameValue,
    localizeUmkm: sameValue,
    localizePaket: sameValue,
    localizeGuide: sameValue,
    localizeBooking: sameValue
  };
}
