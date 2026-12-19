import { ref, computed } from 'vue';
import { STOP_NOTES_EN, DEST_EN, UMKM_EN } from './enContentMaps';

const STORAGE_KEY = 'th_locale_v1';

function loadInitialLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

const locale = ref(loadInitialLocale());

if (typeof document !== 'undefined') {
  document.documentElement.lang = locale.value;
}

const PAKET_EN = {
  'pkt-01': {
    nama: 'Keraton, Taman Sari & Malioboro Heritage Route',
    kategori: 'Culture & Culinary',
    durasi: 'Full Day (08:30 - 20:00)',
    diskonLabel: '15% Real Dining Coupons',
    ringkasan:
      'A one-way heritage corridor through Yogyakarta Sultanate history from the Keraton Palace, Taman Sari Water Castle, and Kotagede heritage lanes to Malioboro Street.',
    termasukInfo: 'Keraton & Taman Sari entrance tickets, Ring-1 walking map, plus E-Coupons at Gudeg Yu Djum, Brongkos Handayani, Warung Jawi & Lumpia Samijaya.',
    tidakTermasukInfo: 'Local transport between quarters & personal meals at outlets.',
    fasilitas: [
      'Keraton & Taman Sari entrance ticket coordination',
      '15% E-Coupon at Gudeg Yu Djum Pusat Wijilan & Warung Brongkos Handayani',
      '15% E-Coupon at Warung Jawi Kotagede & Lumpia Samijaya Malioboro',
      'Ring-1 walking map connecting Keraton, Kotagede & Malioboro'
    ]
  },
  'pkt-02': {
    nama: 'Prambanan Temple, Breksi Cliff & Obelix Hills Route',
    kategori: 'History & Modern Sunset',
    durasi: 'Full Day (08:00 - 20:00)',
    diskonLabel: '20% Nearby Resto Coupons',
    ringkasan:
      'An iconic blend of Ancient Mataram civilization at Prambanan and Ratu Boko, carved reliefs at Breksi Cliff, and a panoramic modern sunset at Obelix Hills.',
    termasukInfo: 'Prambanan, Ratu Boko, Breksi Cliff, Obelix Hills tickets plus E-Coupons at Kali Opak Resto, Boko Sunset Resto, Watu Langit & Kayangan Kopi.',
    tidakTermasukInfo: 'Inter-stop vehicle transport & personal meals.',
    fasilitas: [
      'Prambanan Temple, Ratu Boko & Breksi Cliff entrance tickets',
      '15% E-Coupon at Kali Opak Resto & Boko Sunset Resto',
      '15–20% E-Coupon at Watu Langit Jogja Coffee & Kayangan Kopi Wukirharjo',
      'Golden-hour timing guide for the western cliff deck at Obelix Hills'
    ]
  },
  'pkt-03': {
    nama: 'Exclusive Merapi, Ullen Sentalu & Obelix Village',
    kategori: 'Nature & Family',
    durasi: 'Full Day (06:30 - 18:30)',
    diskonLabel: 'Kopi Klotok & Merapi Pass',
    ringkasan:
      'Full Merapi slope exploration starting from sunrise at Bunker Kaliadem, a curated cultural tour at Ullen Sentalu Museum, Ledok Sambi riverside, and Obelix Village gardens.',
    termasukInfo: 'Kaliadem, Ullen Sentalu curated tour, Obelix Village tickets & E-Coupons at Warung Kopi Merapi, Mbah Carik, Ledok Sambi & Waroeng Kopi Klotok.',
    tidakTermasukInfo: 'Optional Merapi 4x4 Jeep rental, transport & personal meals.',
    fasilitas: [
      'Curated cultural tour entry at Ullen Sentalu Museum & Kaliadem access',
      '20% E-Coupon at Warung Kopi Merapi Kepuharjo & 15% Waroeng Kopi Klotok Pakem',
      '15% E-Coupon at Jadah Tempe Mbah Carik & Warung Kopi Ledok Sambi',
      'Backroad guidance along the scenic Kaliurang slope corridor'
    ]
  },
  'pkt-04': {
    nama: 'Mangunan Pine Forest, Sand Dunes & Obelix Sea View',
    kategori: 'Nature & Ocean Cliffs',
    durasi: 'Full Day (07:00 - 19:30)',
    diskonLabel: 'Klathak & Coastal Coupons',
    ringkasan:
      'A one-way scenic path from morning mist in Mangunan Pine Forest, Kasongan pottery workshops, and Parangkusumo Sand Dunes to oceanfront dusk at Obelix Sea View.',
    termasukInfo: 'Mangunan, Sand Dunes, Obelix Sea View tickets & E-Coupons at Kopi Natadamar, Sate Klathak Pak Pong, Depok Morotuman & RM Bu Aminah.',
    tidakTermasukInfo: 'Private/rental transport & on-site dining.',
    fasilitas: [
      'Mangunan Pine Forest, Parangkusumo Sand Dunes & Obelix Sea View entry',
      '15% E-Coupon at Kedai Kopi Natadamar Mangunan & Sate Klathak Pak Pong',
      '15% E-Coupon at RM Seafood Pantai Depok Morotuman & 20% RM Bu Aminah',
      'Southern cliff sunset timing tips without heavy queues'
    ]
  },
  'pkt-05': {
    nama: 'Pindul Cave, Indrayanti Beach & HeHa Ocean View',
    kategori: 'Coastline & Cliff Sunset',
    durasi: 'Full Day (07:00 - 20:00)',
    diskonLabel: '15% Beachfront Dining',
    ringkasan:
      'Complete Gunungkidul karst adventure from Pindul Cave river tubing, Drini lagoon, and Indrayanti white sands to dramatic ocean cliffs at HeHa Ocean View.',
    termasukInfo: 'Pindul Cave tubing gear & ticket, Drini, Indrayanti, HeHa Ocean View & E-Coupons at Mbah Jirak, On The Rock, Indrayanti Resto & Taman Watu.',
    tidakTermasukInfo: 'Coastal vehicle transport & personal seafood meals.',
    fasilitas: [
      'Pindul Cave tubing ticket & safety equipment',
      '15% E-Coupon at Warung Sego Abang Mbah Jirak & On The Rock Cafe Pantai Drini',
      '15% E-Coupon at Indrayanti Resto Tepus & Taman Watu Cafe & Resort',
      'Priority local coastal corridor guide coordination'
    ]
  },
  'pkt-06': {
    nama: 'Kalibiru, Mudal River, Sermo Reservoir & Glagah Beach',
    kategori: 'Ecotourism & Hidden Gem',
    durasi: 'Full Day (07:30 - 18:00)',
    diskonLabel: '20% Kopi Pari & Glagah',
    ringkasan:
      'A lush Menoreh Hills journey covering Kalibiru highland views, turquoise Mudal River springs, calm Sermo Reservoir banks, and tetrapod piers at Glagah Beach.',
    termasukInfo: 'Kalibiru, Mudal River, Sermo Reservoir, Glagah entry & E-Coupons at Puncak Kalibiru, Kedai Kopi Pari, Waduk Sermo & Seafood Yu Gun.',
    tidakTermasukInfo: 'Menoreh ridge transport & personal meals.',
    fasilitas: [
      'Kalibiru, Mudal Eco-Park, Sermo Reservoir & Glagah Beach tickets',
      '20% E-Coupon at Warung Puncak Kalibiru & Kedai Kopi Pari Menoreh',
      '15% E-Coupon at Warung Nila Waduk Sermo & RM Seafood Yu Gun Laguna Glagah',
      'Scenic Menoreh ridge route map friendly for both cars and motorbikes'
    ]
  },
  'pkt-07': {
    nama: 'Breksi Cliff & Obelix Hills Express Sunset (Half-Day)',
    kategori: 'Sunset & Hilltop Dining',
    durasi: 'Half Day (15:00 - 19:30)',
    diskonLabel: 'Watu Langit & Kayangan',
    ringkasan:
      'An unhurried afternoon escape: admire Sambirejo cliff relief carvings at Tebing Breksi before heading straight to golden hour on the Obelix Hills cliff deck.',
    termasukInfo: 'Breksi Cliff & Obelix Hills entry tickets plus E-Coupons at Watu Langit Jogja Coffee & Kayangan Kopi Wukirharjo.',
    tidakTermasukInfo: 'Transport & personal afternoon snacks.',
    fasilitas: [
      'Tebing Breksi & Obelix Hills Sunset Pass',
      '15% E-Coupon at Watu Langit Jogja Coffee & Resto Sambirejo',
      '20% E-Coupon at Kayangan Kopi & Resto Wukirharjo (500m from Obelix Hills)'
    ]
  },
  'pkt-08': {
    nama: 'Mangunan Dawn Pines & Kasongan Pottery (Half-Day)',
    kategori: 'Nature & Craft',
    durasi: 'Half Day (06:30 - 11:30)',
    diskonLabel: 'Natadamar & Omah Sawah',
    ringkasan:
      'A crisp morning retreat beneath Mangunan pine canopies followed by a relaxed studio visit in Kasongan and authentic Bantul countryside dining.',
    termasukInfo: 'Mangunan Pine Forest entry, Kasongan studio access & E-Coupons at Kedai Kopi Natadamar & Waroeng Pohon Omah Sawah.',
    tidakTermasukInfo: 'Transport & personal craft purchases.',
    fasilitas: [
      'Morning entry to Mangunan Pine Forest & Kasongan pottery quarter access',
      '15% E-Coupon at Kedai Kopi Natadamar Mangunan',
      '15% E-Coupon at Waroeng Pohon Omah Sawah Bantul (near Kasongan)'
    ]
  },
  'pkt-09': {
    nama: 'Iconic City Evening: Gembira Loka, Prawirotaman & Zero Km',
    kategori: 'Family & Night Culinary',
    durasi: 'Half Day (13:00 - 20:30)',
    diskonLabel: '15% Gelato & Bakmi Coupons',
    ringkasan:
      'A lively afternoon-to-evening loop from botanical wildlife walks at Gembira Loka Zoo and artisan gelato in Prawirotaman to colonial night lights at Zero Kilometer Point.',
    termasukInfo: 'Gembira Loka Zoo ticket & E-Coupons at Tempo Gelato Prawirotaman, Bakmi Jawa Prawirotaman & Lumpia Samijaya.',
    tidakTermasukInfo: 'Local transport & personal snacks.',
    fasilitas: [
      'Gembira Loka Zoo entrance ticket & Prawirotaman–Zero Km walking map',
      '10% E-Coupon at Tempo Gelato & Kopi Prawirotaman',
      '15% E-Coupon at Bakmi Jawa Prawirotaman & Lumpia Samijaya'
    ]
  },
  'pkt-10': {
    nama: 'Art & Heritage Trail: Lost World Castle, Monjali & Affandi',
    kategori: 'Culture & Merapi Views',
    durasi: 'Full Day (07:00 - 17:30)',
    diskonLabel: '15% Slope & Joglo Coupons',
    ringkasan:
      'Explore Sleman artistry and history from volcanic stone ramparts at The Lost World Castle and Monjali Monument to expressionist masterpieces at Museum Affandi.',
    termasukInfo: 'Lost World Castle, Monjali, Museum Affandi tickets & E-Coupons at Kopi Kaki Merapi, Warung Joglo Monjali & Gudeg Affandi.',
    tidakTermasukInfo: 'Inter-stop transport & personal meals.',
    fasilitas: [
      'Entrance tickets to The Lost World Castle, Monjali, Museum Affandi & Kalasan Temple',
      '15% E-Coupon at Kopi Kaki Merapi Petung & Warung Joglo Monjali',
      '15% E-Coupon at Gudeg & Kopi Gajah Wong Affandi'
    ]
  },
  'pkt-11': {
    nama: 'Sea of Clouds Bantul: Bukit Panguk, Pengger & Goa Cemara',
    kategori: 'Sunrise & Pine Coast',
    durasi: 'Full Day (05:00 - 18:00)',
    diskonLabel: '15% Tiwul & Seafood Coupons',
    ringkasan:
      'A full scenic Bantul circuit from dawn mist above Oyo River at Bukit Panguk Kediwung and shaded Pinus Pengger trails to casuarina groves at Goa Cemara Beach.',
    termasukInfo: 'Bukit Panguk, Pinus Pengger, Goa Cemara tickets & E-Coupons at Tiwul Panguk, Wedang Pengger & Seafood Cemara Asri.',
    tidakTermasukInfo: 'Transport & personal souvenirs.',
    fasilitas: [
      'Bukit Panguk Kediwung, Hutan Pinus Pengger & Goa Cemara Beach tickets',
      '15% E-Coupon at Warung Tiwul Panguk & Wedang Uwuh Pengger',
      '15% E-Coupon at RM Seafood Cemara Asri Sanden'
    ]
  },
  'pkt-12': {
    nama: 'East Lagoon Trail: Ngobaran, Kukup, Nglambor & Jungwok',
    kategori: 'Snorkeling & Ocean Cliffs',
    durasi: 'Full Day (07:00 - 19:30)',
    diskonLabel: '15% Lobster & Seafood Coupons',
    ringkasan:
      'Eastern Gunungkidul coastline adventure spanning cliffside temples at Ngobaran, Kukup coral bridge, calm snorkeling at Nglambor, and Jungwok Blue Ocean dusk.',
    termasukInfo: 'Ngobaran, Kukup, Nglambor, Jungwok tickets & E-Coupons at Seafood Karang Kukup, Warung Lobster Jungwok & Indrayanti Resto.',
    tidakTermasukInfo: 'Optional snorkel gear rental & transport.',
    fasilitas: [
      'Entry tickets to Ngobaran, Kukup, Nglambor & Jungwok Blue Ocean',
      '15% E-Coupon at Warung Seafood Karang Kukup & Indrayanti Resto',
      '15% E-Coupon at Warung Lobster Wediombo–Jungwok'
    ]
  },
  'pkt-13': {
    nama: 'Ancient Temples Morning: Kalasan, Sewu & Plaosan (Half-Day)',
    kategori: 'History & Architecture',
    durasi: 'Half Day (07:00 - 12:00)',
    diskonLabel: '15% Soto & Coffee Coupons',
    ringkasan:
      'A calm morning loop linking three 8th–9th century Buddhist and Hindu temples across the Prambanan plain away from peak afternoon crowds.',
    termasukInfo: 'Kalasan, Sewu, Plaosan tickets & E-Coupons at Soto Bathok Kalasan, Kali Opak Resto & Wedang Kopi Prambanan.',
    tidakTermasukInfo: 'Transport & personal meals.',
    fasilitas: [
      'Kalasan, Sewu & Plaosan temple entrance coordination',
      '15% E-Coupon at Soto Bathok Kalasan & Kali Opak Resto',
      '20% E-Coupon at Wedang Kopi Prambanan'
    ]
  },
  'pkt-14': {
    nama: 'Wanatirta Mangrove & Glagah Lagoon Express (Half-Day)',
    kategori: 'Coastal Ecotourism',
    durasi: 'Half Day (07:00 - 11:30)',
    diskonLabel: '15% Glagah Seafood Coupon',
    ringkasan:
      'A breezy morning escape minutes from YIA Airport: stroll bamboo boardwalks through Wanatirta mangroves before unwinding at Glagah Beach lagoon.',
    termasukInfo: 'Wanatirta Mangrove & Glagah Beach entry plus E-Coupons at RM Seafood Yu Gun & Batik Geblek Renteng.',
    tidakTermasukInfo: 'Transport & personal meals.',
    fasilitas: [
      'Wanatirta Mangrove & Glagah Beach Lagoon entrance tickets',
      '15% E-Coupon at RM Seafood Yu Gun Laguna Glagah',
      '10% E-Coupon at Batik Geblek Renteng Sembung Lendah'
    ]
  }
};

const GUIDE_EN = {
  'guide-01': {
    pengalaman: '7 Years',
    spesialisasi:
      'Mataram Sultanate history, Kalang architectural heritage, and authentic Wijilan–Ngasem street culinary trails.'
  },
  'guide-02': {
    pengalaman: '6 Years',
    spesialisasi:
      'Ramayana relief interpretation, quiet temple trails at Plaosan–Ijo, and Ratu Boko sunset vantage points.'
  },
  'guide-03': {
    pengalaman: '5 Years',
    spesialisasi:
      'Merapi volcanic geosciences, Ullen Sentalu art curation, and smallholder slope coffee experiences.'
  },
  'guide-04': {
    pengalaman: '5 Years',
    spesialisasi:
      'Dlingo morning mist trails, Kasongan pottery studios, Giriloyo hand-drawn batik, and sate klathak stalls.'
  },
  'guide-05': {
    pengalaman: '8 Years',
    spesialisasi:
      'Gunungsewu karst geopark exploration, cave safety protocols, and transparent coastal seafood recommendations.'
  },
  'guide-06': {
    pengalaman: '4 Years',
    spesialisasi:
      'Menoreh Hills ecotourism, Nglinggo tea plantation walks, Geblek Renteng batik, and village culinary stops.'
  }
};

const messages = {
  id: {
    nav: {
      home: 'Beranda',
      explore: 'Peta & UMKM',
      packages: 'Paket Wisata',
      partner: 'Mitra UMKM',
      admin: 'Konsol Admin',
      save: 'Simpan',
      myTickets: 'Tiket Saya',
      bookNow: 'Pesan Paket',
      bookNowShort: 'Pesan',
      login: 'Masuk',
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
      desc: 'Seluruh pilihan wisata di Texas Holdem Tour dirancang sebagai paket rute searah—sudah mencakup destinasi ikonik dan e-kupon kuliner UMKM lokal tanpa ribet pesan satu-satu.',
      cta: 'Lihat Semua Paket Perjalanan'
    },
    home: {
      featuredTitle: 'Destinasi Unggulan Lintas Wilayah',
      featuredDesc: 'Pilihan titik terbaik di Kota Yogyakarta, Sleman, Bantul, Gunungkidul, dan Kulon Progo lengkap dengan status buka otomatis dan mitra UMKM sekitar.',
      viewAllDest: 'Lihat Semua Destinasi',
      corridorTitle: 'Rute & Paket Wisata Yogyakarta',
      corridorDesc: 'Setiap rute merangkai pemberhentian searah lengkap dengan kalkulator budget real-time dan E-Kupon diskon mitra UMKM.',
      openCalcCta: 'Buka Kalkulator & Reservasi',
      choosePaketCta: 'Pilih Paket Ini',
      workflowTitle: 'Cara Kerja Paket & Klaim E-Kupon',
      workflowDesc: 'Semua paket dilengkapi panduan alur searah serta E-Kupon makan yang terhubung langsung ke rumah makan asli di dekat tempat wisata.',
      step1Title: 'Pilih Rute Searah',
      step1Desc: 'Destinasi disusun berurutan dari pagi sampai sunset di satu koridor kabupaten agar waktu liburan hemat tanpa bolak-balik.',
      step2Title: 'Pesan Tanpa Login',
      step2Desc: 'Tentukan jumlah peserta, cek estimasi makan & pemandu opsional, lalu terbitkan QR Pass langsung di halaman ini.',
      step3Title: 'Bayar di Lokasi',
      step3Desc: 'Tanpa uang muka atau transfer online. Tiket wisata dan pesanan makan Anda bayar langsung saat tiba di tempat.',
      step4Title: 'Tukar Kupon Kuliner Nyata',
      step4Desc: 'Tunjukkan QR & kode kupon di rumah makan nyata di sekitar objek wisata untuk menikmati potongan harga langsung.',
      regionStripLabel: 'JELAJAH DESTINASI & KULINER PER WILAYAH:',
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
      title: 'Peta Rute Paket Wisata & UMKM Ring-1',
      destTab: 'Paket Perjalanan',
      umkmTab: 'UMKM Ring-1',
      searchPlaceholder: 'Cari paket, rute, destinasi dalam paket, atau menu UMKM...',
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
      backToDirectory: 'Kembali ke Peta & Direktori',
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
      title: 'Pilihan Paket Wisata, Kalkulator Budget & Travel Pass',
      desc: 'Tersedia pilihan rute satu hari penuh maupun setengah hari (Half-Day) yang mencakup destinasi ikonik Yogyakarta, lengkap dengan estimasi biaya dan E-Kupon UMKM.',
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
      foodEst: 'Estimasi Makan UMKM',
      guideFee: 'Pemandu Lokal',
      couponSave: 'Hemat E-Kupon UMKM',
      totalEst: 'Estimasi Total Trip',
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
      instruction: 'Tunjukkan Travel Pass & QR Code ini di gerai mitra UMKM untuk klaim potongan langsung di lokasi.',
      printPdf: 'Cetak / Simpan PDF',
      copyCode: 'Salin Kode Kupon',
      copied: 'Tersalin!',
      saveCalendar: 'Simpan ke Kalender (.ics)',
      waConfirm: 'Konfirmasi WhatsApp',
      notes: 'Catatan'
    },
    mitra: {
      title: 'Gabung ke Jaringan Ring-1 Destinasi DIY',
      desc: 'Gratis tanpa komisi penjualan. Daftarkan warung kuliner, studio kerajinan, atau toko oleh-oleh Anda agar tampil otomatis di halaman detail destinasi terdekat dan peta.',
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
      promoLabel: 'Promo E-Kupon',
      chatWa: 'Chat WA'
    },
    guideCard: {
      recommendedBadge: 'Rekomendasi Otomatis Koridor',
      ratePerSession: 'Tarif / Sesi',
      contactWa: 'Hubungi via WA'
    },
    footer: {
      tagline: 'Nikmati kemudahan merencanakan liburan di Yogyakarta bersama Texas Holdem Tour. Mulai dari paket wisata kurasi, pemandu lokal berlisensi, hingga kuliner dan kerajinan UMKM lokal dalam satu layanan yang profesional dan tepercaya.',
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
      srv4: 'Direktori UMKM Ring-1',
      srv5: 'Kemitraan Gerai UMKM',
      navHeading: 'Navigasi',
      copyright: '© 2026 Texas Holdem Tour · Daerah Istimewa Yogyakarta. Seluruh hak cipta dilindungi.'
    }
  },
  en: {
    nav: {
      home: 'Home',
      explore: 'Map & UMKM',
      packages: 'Tour Packages',
      partner: 'UMKM Partners',
      admin: 'Admin Console',
      save: 'Saved',
      myTickets: 'My Tickets',
      bookNow: 'Book Package',
      bookNowShort: 'Book',
      login: 'Sign In',
      partnerPortal: 'Partner & Admin Portal',
      logout: 'Sign Out',
      passport: 'Traveler Portal',
      partnerHub: 'Partner Hub',
      adminConsole: 'Admin Console',
      brandSub: 'Yogyakarta Travel Atlas'
    },
    hero: {
      regency: 'Regency / City',
      allRegencies: 'All 5 Yogyakarta Regions',
      duration: 'Package Duration',
      allDurations: 'All Durations',
      vibeTime: 'Package Duration',
      allVibeTime: 'All Durations',
      budget: 'Package Budget Tier',
      allBudget: 'All Budget Tiers',
      free: 'Free (Rp0)',
      hemat: 'Budget',
      menengah: 'Mid-range',
      eksklusif: 'Exclusive',
      exploreCta: 'Find Packages'
    },
    statement: {
      titleLead: 'One calm route across five regions,',
      titleAccent: 'curated neatly as travel packages.',
      desc: 'Every trip on Texas Holdem Tour is organized as a one-way tour package—combining iconic landmarks and verified local UMKM dining e-coupons in a single booking.',
      cta: 'Browse All Tour Packages'
    },
    home: {
      featuredTitle: 'Featured Destinations Across Yogyakarta',
      featuredDesc: 'Curated landmarks across Yogyakarta City, Sleman, Bantul, Gunungkidul, and Kulon Progo complete with live opening status and nearby Ring-1 UMKM.',
      viewAllDest: 'View All Destinations',
      corridorTitle: 'Curated Routes & Tour Packages',
      corridorDesc: 'Sequential one-way corridors with a real-time trip budget calculator and verified local UMKM discount e-coupons.',
      openCalcCta: 'Open Calculator & Reserve',
      choosePaketCta: 'Select This Route',
      workflowTitle: 'How Corridor Packages & E-Coupons Work',
      workflowDesc: 'Every tour package pairs one-way sightseeing with verified dining E-Coupons at real restaurants near each attraction.',
      step1Title: 'Pick a One-Way Route',
      step1Desc: 'Stops run smoothly from morning to sunset inside one region so you spend time exploring instead of backtracking.',
      step2Title: 'Reserve Without Sign-In',
      step2Desc: 'Adjust travelers, toggle a local guide if needed, and generate your official QR Travel Pass right on the landing page.',
      step3Title: 'Pay Directly On-Site',
      step3Desc: 'No advance transfer or booking fee—entrance tickets and meals are paid straightforwardly when you arrive.',
      step4Title: 'Redeem Real Eatery Coupons',
      step4Desc: 'Present your QR Pass at authentic partner restaurants right beside each landmark to receive instant dining discounts.',
      regionStripLabel: 'EXPLORE DESTINATIONS & DINING BY REGION:',
      directoryLink: 'Browse Local Directory',
      umkmTitle: 'Local Eateries, Artisans & Souvenirs',
      umkmDesc: 'Support neighborhood merchants around tourist landmarks with instant in-person e-coupon discounts.',
      registerUmkmCta: 'Register Your UMKM Store',
      guidesTitle: 'Corridor Specialist Local Guides',
      guidesDesc: 'Connect directly with experienced licensed guides matched to your corridor via WhatsApp.',
      viewGuidesCta: 'View All Guides',
      destinationsCountLabel: 'Destinations'
    },
    explore: {
      title: 'Tour Package Routes & Ring-1 UMKM Map',
      destTab: 'Tour Packages',
      umkmTab: 'Ring-1 UMKM',
      searchPlaceholder: 'Search packages, routes, stops, or UMKM menus...',
      allRegencies: 'All Regencies (5 DIY)',
      allVibes: 'All Vibes',
      allTimes: 'All Best Times',
      allBudgets: 'All Budgets',
      budgetFree: 'Free (Rp0)',
      budgetHemat: 'Budget (≤ Rp20k)',
      budgetMid: 'Mid-range (21–50k)',
      budgetExclusive: 'Exclusive (> Rp50k)',
      reset: 'Reset',
      corridorOverlayLabel: 'MAP CORRIDOR ROUTE:',
      allPoints: 'All Landmarks',
      emptyWisataTitle: 'No destinations match your filters',
      emptyWisataDesc: 'Try loosening your regency, vibe, or best time filter.',
      showAllWisata: 'Show All Destinations',
      emptyUmkmTitle: 'No UMKM partners match your filters',
      resetFilter: 'Reset Filters'
    },
    dest: {
      backToDirectory: 'Back to Map & Directory',
      backToExplore: 'Back to Explore',
      notFound: 'Destination not found.',
      savedBtn: 'Saved in Wishlist',
      saveBtn: 'Save Destination',
      bestTime: 'Best Time',
      ticketPrice: 'Entrance Ticket',
      openingHours: 'Opening Hours',
      regionCorridor: 'Region & Corridor',
      fromCenter: 'From City Center (Tugu)',
      aboutPrefix: 'About',
      addressLabel: 'Address',
      connectedPackages: 'Connected Corridor Packages',
      calcAndBook: 'Estimate & Book',
      mapCaptionPrefix: 'Green pins mark the primary landmark and terracotta pins show',
      mapCaptionSuffix: 'verified Ring-1 UMKM merchants nearby.',
      umkmSectionPrefix: 'Eat & Shop Around',
      umkmSectionDesc:
        'Every partner below lists estimated walking minutes, signature specialties, e-coupon codes (redeemed directly via your tour package), and Google Maps directions.',
      guidesTitle: 'Local Specialist Guides for This Region',
      guidesDescPrefix: 'Matched automatically based on the',
      guidesDescSuffix: 'corridor. Tap WhatsApp to send a pre-filled inquiry.'
    },
    paket: {
      title: 'Tour Packages, Budget Calculator & Travel Pass',
      desc: 'Choose between full-day corridor itineraries or express half-day trips across Yogyakarta, complete with transparent cost estimates and UMKM e-coupons.',
      all: 'All',
      halfDay: 'Half-Day',
      fullDay: 'Full-Day',
      hemat: 'Budget',
      menengah: 'Mid-range',
      eksklusif: 'Exclusive',
      allDurations: 'All Durations',
      allRegencies: 'All Regions',
      viewCards: 'Card View',
      viewCompare: 'Compare Table',
      sortCurated: 'Curated Order',
      sortLowest: 'Lowest Price',
      sortDiscount: 'Highest Discount',
      step1Title: 'Filter & Choose Package',
      step2Title: 'Review Route & Coupons',
      step3Title: 'Estimate & Issue Pass',
      includedLabel: 'Includes',
      excludedLabel: 'Excludes',
      selectedActive: 'Selected',
      selectSimulate: 'Select & Estimate Budget',
      detailsToggle: 'Facilities & Coupons',
      itineraryTitle: 'Route Stop Sequence',
      couponsIncludedTitle: 'Real Nearby Restaurant Coupons Included',
      participants: 'Travelers',
      includeGuideLabel: 'Include Local Tour Guide',
      guideFlatNote: 'Session fee shared across your group',
      ticketCoord: 'Tickets & Package Coordination',
      foodEst: 'Estimated UMKM Meals',
      guideFee: 'Local Tour Guide',
      couponSave: 'UMKM E-Coupon Savings',
      totalEst: 'Estimated Trip Total',
      perPersonNet: 'per traveler (pay directly on-site)',
      issuePass: 'Issue Travel Pass & E-Coupon',
      issuingPass: 'Issuing Travel Pass...',
      noGatewayNote: 'No upfront online payment required. Settle destination tickets and UMKM purchases directly on-site.',
      guideSectionTitle: 'Local Guides for',
      allGuidesTitle: 'All Yogyakarta Local Guides',
      resetFilters: 'Reset All Filters',
      emptyTitle: 'No packages match this filter',
      emptyDesc: 'Reset budget, duration, or region filters to see all available routes.',
      colPackage: 'Holiday Package',
      colRegion: 'Region & Duration',
      colStops: 'Key Stops',
      colPrice: 'Price / Pax',
      colCoupon: 'UMKM Savings',
      colAction: 'Select',
      chooseBtn: 'Select',
      activeBtn: 'Selected'
    },
    pass: {
      official: 'OFFICIAL TRAVEL PASS & E-COUPON',
      couponCode: 'OFFICIAL E-COUPON CODE',
      orderer: 'Lead Traveler',
      date: 'Visit Date',
      pax: 'Group Size',
      totalLocation: 'Package Total (Pay On-Site)',
      includedGuide: 'Assigned Local Guide',
      routeOrder: 'CORRIDOR STOP SEQUENCE',
      facilities: 'INCLUDED BENEFITS & DISCOUNTS',
      instruction: 'Present this Travel Pass & QR Code at partner UMKM merchants to redeem discounts directly on-site.',
      printPdf: 'Print / Save PDF',
      copyCode: 'Copy Coupon Code',
      copied: 'Copied!',
      saveCalendar: 'Save to Calendar (.ics)',
      waConfirm: 'Confirm via WhatsApp',
      notes: 'Notes'
    },
    mitra: {
      title: 'Join Yogyakarta Ring-1 UMKM Network',
      desc: 'Zero sales commission. Register your culinary stall, craft workshop, or souvenir store so travelers discover you directly on nearby destination pages and maps.',
      managePortalBtn: 'Manage Outlets in Partner Hub',
      formHeading: 'Business & Location Information',
      previewHeading: 'Live Card Preview on Travel Atlas',
      previewDesc: 'Your card automatically displays live WIB opening status, walking minutes, package e-coupon code, and Google Maps link.',
      submitBtn: 'Submit for Admin Approval',
      submittingBtn: 'Submitting registration...'
    },
    wishlist: {
      title: 'Saved Destinations',
      emptyTitle: 'Your wishlist is empty',
      emptyDesc: 'Tap the bookmark icon on any destination card to start planning your itinerary.',
      clearBtn: 'Clear All',
      packagesBtn: 'View Tour Packages'
    },
    umkmCard: {
      discountPrefix: 'Save',
      walkSuffix: 'min walk',
      signatureLabel: 'Signature',
      promoLabel: 'E-Coupon Promo',
      chatWa: 'WhatsApp'
    },
    guideCard: {
      recommendedBadge: 'Automatic Corridor Match',
      ratePerSession: 'Rate / Session',
      contactWa: 'Contact via WhatsApp'
    },
    footer: {
      tagline: 'Enjoy effortless holiday planning across Yogyakarta with Texas Holdem Tour. From curated tour routes and licensed local guides to verified Ring-1 culinary and craft merchants, everything comes together in one trusted service.',
      addressTitle: 'Texas Holdem Tour Office',
      addressLines: 'Jl. Kaliurang KM 14.5, Umbulmartani, Ngemplak, Sleman Regency, Special Region of Yogyakarta 55584',
      contactHeading: 'Contact Us',
      whatsappLabel: 'WhatsApp',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      servicesHeading: 'Our Services',
      srv1: 'Full-Day Tour Packages',
      srv2: 'Express Half-Day Routes',
      srv3: 'Licensed Local Guides',
      srv4: 'Ring-1 UMKM Directory',
      srv5: 'UMKM Partner Onboarding',
      navHeading: 'Navigation',
      copyright: '© 2026 Texas Holdem Tour · Yogyakarta, Indonesia. All rights reserved.'
    }
  }
};

export function useI18n() {
  const isEn = computed(() => locale.value === 'en');

  function setLocale(next) {
    locale.value = next === 'en' ? 'en' : 'id';
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale.value;
    }
    try {
      localStorage.setItem(STORAGE_KEY, locale.value);
    } catch {
      // ignore
    }
  }

  function toggleLocale() {
    setLocale(locale.value === 'id' ? 'en' : 'id');
  }

  function t(path) {
    const parts = String(path).split('.');
    let cur = messages[locale.value] || messages.id;
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
        cur = cur[p];
      } else {
        return path;
      }
    }
    return cur;
  }

  function localizeTier(tier) {
    if (!isEn.value) return tier;
    if (tier === 'hemat') return 'Budget';
    if (tier === 'menengah') return 'Mid-range';
    if (tier === 'eksklusif') return 'Exclusive';
    return tier;
  }

  function localizeDurationType(durasiTipe) {
    return durasiTipe === 'half-day' ? t('paket.halfDay') : t('paket.fullDay');
  }

  function localizeSlot(slot) {
    if (!isEn.value) return slot;
    const map = { Pagi: 'Morning', Siang: 'Midday', Sore: 'Afternoon', Sunset: 'Sunset', Malam: 'Night' };
    return map[slot] || slot;
  }

  function localizeVibe(vibe) {
    if (!isEn.value) return vibe;
    const map = { Budaya: 'Culture', Kuliner: 'Culinary', Alam: 'Nature', 'Hidden Gem': 'Hidden Gem' };
    return map[vibe] || vibe;
  }

  function localizeBestTime(bestTime) {
    if (!isEn.value) return bestTime;
    const map = {
      'Pagi/Sunrise': 'Morning / Sunrise',
      Siang: 'Midday',
      Sunset: 'Sunset',
      Malam: 'Night'
    };
    return map[bestTime] || bestTime;
  }

  function localizeUmkmCategory(cat) {
    if (!isEn.value) return cat;
    const map = { Kuliner: 'Culinary', Kerajinan: 'Crafts', 'Oleh-oleh': 'Souvenirs' };
    return map[cat] || cat;
  }

  function localizeBookingStatus(status) {
    const s = String(status || 'confirmed').toLowerCase();
    if (!isEn.value) {
      if (s === 'pending') return 'menunggu';
      if (s === 'confirmed') return 'terkonfirmasi';
      if (s === 'selesai') return 'selesai';
      return status;
    }
    if (s === 'pending') return 'Pending';
    if (s === 'confirmed') return 'Confirmed';
    if (s === 'selesai') return 'Completed';
    return status;
  }

  function localizeLanguages(langs = []) {
    if (!isEn.value) return langs;
    const map = {
      Indonesia: 'Indonesian',
      Inggris: 'English',
      'Jawa Krama': 'Javanese (Krama)',
      Jawa: 'Javanese',
      'Jepang Dasar': 'Basic Japanese',
      'Jerman Dasar': 'Basic German',
      'Belanda Dasar': 'Basic Dutch'
    };
    return langs.map((l) => map[l] || l);
  }

  function localizeRegion(region) {
    if (!isEn.value) return region;
    if (region === 'Kota Yogyakarta') return 'Yogyakarta City';
    return region;
  }

  function localizeDestination(dest) {
    if (!dest || !isEn.value) return dest;
    const tr = DEST_EN[dest.id];
    return {
      ...dest,
      nama: tr?.nama || dest.nama,
      kabupaten: localizeRegion(dest.kabupaten),
      ringkas: tr?.ringkas || dest.ringkas,
      deskripsi: tr?.deskripsi || dest.deskripsi,
      highlightEditorial: tr?.highlightEditorial || dest.highlightEditorial
    };
  }

  function localizeUmkm(u) {
    if (!u || !isEn.value) return u;
    const tr = UMKM_EN[u.id];
    const destTr = DEST_EN[u.wisataId];
    return {
      ...u,
      kabupaten: localizeRegion(u.kabupaten),
      namaWisata: destTr?.nama || u.namaWisata,
      menuAndalan: tr?.menuAndalan || u.menuAndalan,
      alamat: tr?.alamat || u.alamat
    };
  }

  function localizePaket(pkt) {
    if (!pkt || !isEn.value) return pkt;
    const tr = PAKET_EN[pkt.id];
    const localizedStops = Array.isArray(pkt.stops)
      ? pkt.stops.map((s) => {
          const dTr = DEST_EN[s.wisataId];
          const noteEn = STOP_NOTES_EN[`${pkt.id}:${s.urutan}`];
          return {
            ...s,
            waktuSlot: localizeSlot(s.waktuSlot),
            kabupaten: localizeRegion(s.kabupaten),
            namaWisata: dTr?.nama || s.namaWisata,
            catatanRute: noteEn || s.catatanRute
          };
        })
      : [];
    const localizedCoupons = Array.isArray(pkt.coupons)
      ? pkt.coupons.map((c) => {
          const uTr = UMKM_EN[c.umkmId];
          return {
            ...c,
            kategori: localizeUmkmCategory(c.kategori),
            kabupaten: localizeRegion(c.kabupaten),
            menuAndalan: uTr?.menuAndalan || c.menuAndalan,
            alamat: uTr?.alamat || c.alamat
          };
        })
      : [];
    if (!tr) {
      return {
        ...pkt,
        kabupaten: localizeRegion(pkt.kabupaten),
        stops: localizedStops,
        coupons: localizedCoupons
      };
    }
    return {
      ...pkt,
      nama: tr.nama,
      kategori: tr.kategori,
      kabupaten: localizeRegion(pkt.kabupaten),
      durasi: tr.durasi,
      diskonLabel: tr.diskonLabel,
      ringkasan: tr.ringkasan,
      termasukInfo: tr.termasukInfo,
      tidakTermasukInfo: tr.tidakTermasukInfo,
      fasilitas: tr.fasilitas,
      stops: localizedStops,
      coupons: localizedCoupons
    };
  }

  function localizeGuide(guide) {
    if (!guide || !isEn.value) return guide;
    const tr = GUIDE_EN[guide.id];
    return {
      ...guide,
      kabupaten: localizeRegion(guide.kabupaten),
      pengalaman: tr?.pengalaman || String(guide.pengalaman || '').replace(/Tahun/i, 'Years'),
      spesialisasi: tr?.spesialisasi || guide.spesialisasi,
      bahasa: localizeLanguages(guide.bahasa || [])
    };
  }

  function localizeBooking(bk) {
    if (!bk || !isEn.value) return bk;
    const tr = PAKET_EN[bk.paketId];
    return {
      ...bk,
      kabupaten: localizeRegion(bk.kabupaten),
      namaPaket: tr?.nama || bk.namaPaket,
      durasi: tr?.durasi || bk.durasi,
      stops: Array.isArray(bk.stops)
        ? bk.stops.map((s) => ({
            ...s,
            waktuSlot: localizeSlot(s.waktuSlot),
            namaWisata: (s.wisataId && DEST_EN[s.wisataId]?.nama) || s.namaWisata
          }))
        : [],
      fasilitasKupon: tr?.fasilitas || bk.fasilitasKupon
    };
  }

  return {
    locale,
    isEn,
    setLocale,
    toggleLocale,
    t,
    localizeTier,
    localizeDurationType,
    localizeSlot,
    localizeVibe,
    localizeBestTime,
    localizeUmkmCategory,
    localizeBookingStatus,
    localizeLanguages,
    localizeRegion,
    localizeDestination,
    localizeUmkm,
    localizePaket,
    localizeGuide,
    localizeBooking
  };
}
