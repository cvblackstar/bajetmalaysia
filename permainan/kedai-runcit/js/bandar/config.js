// Region 3 (the city): every number for running the company lives here.
// The Malay text is also the translation key; English is in js/bandar/en.js.
window.KR = window.KR || {};

KR.bandarConfig = {
  version: 1, saveKey: 'kedaiRuncit.bandar.v1',
  startCash: 50000,                          // from the investor who opened the city
  rescue: { below: 0, amount: 6000 },        // never stuck: the investor tops up, but the brand loses fame
  // Victory: at least `branches` franchises, and every one of them profitable `days` days in a row
  goal: { branches: 5, days: 5 },
  dayMs: 11000,                              // length of the day animation at x1

  // The office. moves = decisions a day, cost = RM a day
  hq: [
    { name: 'Pejabat Kecil', moves: 3, cost: 150 },
    { name: 'Pejabat Besar', moves: 4, cost: 260, price: 9000 },
    { name: 'Menara Ibu Pejabat', moves: 5, cost: 400, price: 18000 }
  ],
  startFame: 20,                             // 0 to 100: how well known the company is
  fame: { mult: [0.92, 1.12], win: 0.35, loss: -0.6 },   // crowd at 0 and at 100; change per profitable or losing branch a day

  types: {
    kedai: { name: 'Kedai Runcit', wage: 190 },
    kafe:  { name: 'Kafe', wage: 230 }
  },
  prices: { murah: 'Murah', biasa: 'Biasa', premium: 'Premium' },

  // base = RM a day left after paying for goods, when everything is average. week = Monday to Sunday.
  // fit and price multiply it; likes = the manager strength that works best here.
  districts: [
    { id: 'taman', name: 'Taman Perumahan', who: 'Keluarga', desc: 'Keluarga cari barang harian yang murah. Hujung minggu paling sibuk.', open: 15000, rent: 265, base: 560, fame: 0,
      week: [0.9, 0.9, 0.9, 0.95, 1, 1.25, 1.2], fit: { kedai: 1.1, kafe: 0.85 }, price: { murah: 1.08, biasa: 1, premium: 0.7 }, likes: 'servis',
      sites: [{ name: 'Dataran Taman', crowd: 1.06, rent: 1.15 }, { name: 'Simpang Sekolah', crowd: 0.97, rent: 0.85 }] },
    { id: 'uni', name: 'Universiti', who: 'Pelajar', desc: 'Pelajar suka tempat lepak yang murah. Hujung minggu ramai balik kampung.', open: 16000, rent: 270, base: 620, fame: 0,
      week: [1.05, 1.05, 1.05, 1.05, 1, 0.75, 0.7], fit: { kedai: 0.9, kafe: 1.1 }, price: { murah: 1.1, biasa: 0.95, premium: 0.55 }, likes: 'kos',
      sites: [{ name: 'Pintu Kampus', crowd: 1.06, rent: 1.15 }, { name: 'Lorong Asrama', crowd: 0.97, rent: 0.85 }] },
    { id: 'industri', name: 'Kawasan Industri', who: 'Pekerja kilang', desc: 'Pekerja syif beli bekal dan makanan ringkas. Ahad kilang tutup.', open: 19000, rent: 440, base: 760, fame: 0,
      week: [1.05, 1.05, 1.05, 1.05, 1.05, 0.9, 0.62], fit: { kedai: 1.12, kafe: 0.8 }, price: { murah: 0.98, biasa: 1.04, premium: 0.62 }, likes: 'kos',
      sites: [{ name: 'Pintu Kilang', crowd: 1.06, rent: 1.15 }, { name: 'Jalan Gudang', crowd: 0.97, rent: 0.85 }] },
    { id: 'lrt', name: 'Stesen LRT', who: 'Penumpang', desc: 'Orang nak cepat pergi dan balik kerja. Hujung minggu lebih tenang.', open: 23000, rent: 640, base: 980, fame: 25,
      week: [1.1, 1.1, 1.1, 1.1, 1.1, 0.8, 0.68], fit: { kedai: 1, kafe: 1.1 }, price: { murah: 0.92, biasa: 1.06, premium: 0.85 }, likes: 'servis',
      sites: [{ name: 'Pintu Stesen', crowd: 1.06, rent: 1.15 }, { name: 'Laluan Pejalan Kaki', crowd: 0.97, rent: 0.85 }] },
    { id: 'pelancong', name: 'Kawasan Pelancong', who: 'Pelancong', desc: 'Pelancong sanggup bayar lebih. Hari biasa sunyi, hujung minggu penuh.', open: 28000, rent: 840, base: 1300, fame: 35,
      week: [0.75, 0.75, 0.78, 0.85, 1.1, 1.5, 1.45], fit: { kedai: 1, kafe: 1.05 }, price: { murah: 0.75, biasa: 1, premium: 1.2 }, likes: 'pemasaran',
      sites: [{ name: 'Tepi Tasik', crowd: 1.06, rent: 1.15 }, { name: 'Pasar Seni', crowd: 0.97, rent: 0.85 }] },
    { id: 'pusat', name: 'Pusat Bandar', who: 'Pekerja pejabat', desc: 'Pekerja pejabat mahu yang terbaik. Hujung minggu bandar kosong, tapi sewa tetap mahal.', open: 34000, rent: 1080, base: 1480, fame: 45,
      week: [1.1, 1.1, 1.15, 1.15, 1.15, 0.68, 0.6], fit: { kedai: 0.85, kafe: 1.15 }, price: { murah: 0.75, biasa: 1, premium: 1.18 }, likes: 'pemasaran',
      sites: [{ name: 'Menara Berkembar', crowd: 1.06, rent: 1.15 }, { name: 'Jalan Bank', crowd: 0.97, rent: 0.85 }] }
  ],
  // Two branches in one district: the same kind share customers, different kinds help each other.
  pair: { same: 0.86, mixed: 1.07 },

  // A new branch has to become known; a neglected one gets shabby.
  known: { start: 0.55, step: 0.06 },
  condition: { floor: 0.68, decay: 4, alone: 7 },          // crowd at 0 condition; points lost a day with and without a manager
  noManager: 0.8,
  morale: { start: 75, day: -2, loss: -7, win: 1, visit: 25, low: 35, quit: 10, lowMult: 0.92 },
  // Per star. crowd and wage are shares; decay = condition points saved a day. A match with the district counts 1.5 times.
  skills: {
    kos:       { name: 'Jimat kos', wage: 0.12, crowd: 0.01, desc: 'Gaji pekerja lebih rendah.' },
    servis:    { name: 'Servis', crowd: 0.05, decay: 0.8, desc: 'Lebih ramai pelanggan, cawangan kekal kemas.' },
    pemasaran: { name: 'Pemasaran', crowd: 0.08, desc: 'Tarik lebih ramai pelanggan.' }
  },
  match: 1.5,
  salary: [0, 60, 105, 165],
  pool: 3, poolDays: [0, 3],                               // new applicants every Monday and Thursday

  renovate: { price: 3500, max: 2, crowd: 0.16, days: 1 }, // closed for a day, then busier for good
  campaigns: {
    kecil: { name: 'Promosi cawangan', price: 450, days: 5, crowd: 0.28, desc: 'Satu cawangan, 5 hari.' },
    besar: { name: 'Kempen seluruh bandar', price: 2400, days: 5, crowd: 0.15, fame: 5, desc: 'Semua cawangan, 5 hari. Syarikat lebih dikenali.' }
  },
  closeBack: 0.4,                                         // share of the opening cost returned when closing a branch
  noise: 0.08,

  // Things that happen in the city. crowd multiplies one district (or everywhere if `d` is missing).
  eventChance: 0.42,
  events: [
    { id: 'pesta',    d: 'uni',       days: 2, crowd: 1.45, name: 'Pesta Konvokesyen', desc: 'Kampus penuh dengan keluarga pelajar.' },
    { id: 'cutiuni',  d: 'uni',       days: 4, crowd: 0.68, name: 'Cuti Semester', desc: 'Ramai pelajar balik kampung.' },
    { id: 'rosak',    d: 'lrt',       days: 1, crowd: 0.6,  name: 'Gangguan LRT', desc: 'Kurang penumpang lalu di stesen.' },
    { id: 'tren',     d: 'lrt',       days: 3, crowd: 1.3,  name: 'Tambang LRT Percuma', desc: 'Stesen jauh lebih sibuk.' },
    { id: 'syif',     d: 'industri',  days: 3, crowd: 1.35, name: 'Kerja Lebih Masa', desc: 'Kilang tambah syif. Pekerja lapar.' },
    { id: 'selenggara', d: 'industri', days: 2, crowd: 0.7, name: 'Kilang Selenggara Mesin', desc: 'Separuh pekerja bercuti.' },
    { id: 'kapal',    d: 'pelancong', days: 2, crowd: 1.55, name: 'Kapal Persiaran Tiba', desc: 'Ribuan pelancong turun ke bandar.' },
    { id: 'jerebu',   d: 'pelancong', days: 2, crowd: 0.7,  name: 'Jerebu Ringan', desc: 'Kurang orang bersiar-siar di luar.' },
    { id: 'expo',     d: 'pusat',     days: 2, crowd: 1.4,  name: 'Ekspo Perniagaan', desc: 'Hotel dan pejabat penuh tetamu.' },
    { id: 'jalan',    d: 'pusat',     days: 3, crowd: 0.8,  name: 'Kerja Jalan', desc: 'Orang elak lalu di pusat bandar.' },
    { id: 'gotong',   d: 'taman',     days: 1, crowd: 1.4,  name: 'Gotong-royong Taman', desc: 'Satu taman keluar rumah pagi ini.' },
    { id: 'pasar',    d: 'taman',     days: 2, crowd: 0.76, name: 'Pasar Malam', desc: 'Orang taman berbelanja di pasar malam.' },
    { id: 'gaji',     days: 2, crowd: 1.18, name: 'Hari Gaji', desc: 'Seluruh bandar rasa mewah sikit.' },
    { id: 'hujan',    days: 1, crowd: 0.86, name: 'Hujan Lebat', desc: 'Ramai duduk di rumah.' }
  ],

  // Letters with two answers. They don't use up a decision. Text and effects are in sim.js.
  letterChance: 0.45,
  letters: {
    paip:     { cost: 900, crowd: 0.72, days: 3 },
    gaji:     { raise: 20, morale: -30, up: 20 },
    tv:       { cost: 1600, fame: 8 },
    pembekal: { cost: 1500, margin: 0.08, days: 12 },
    pinjaman: { cash: 15000, pay: 1150, days: 15 },
    latihan:  { cost: 800, morale: 18 },
    amal:     { cost: 700, fame: 5 }
  },

  // People who can run a branch. Portraits: stickers/bandar/<id>.webp
  managers: [
    { id: 'farah',  name: 'Farah',   skill: 'servis',    stars: 1, look: 'casual_female', seed: 10, bio: 'Ingat nama setiap pelanggan.' },
    { id: 'danish', name: 'Danish',  skill: 'pemasaran', stars: 1, look: 'casual_male', seed: 5, bio: 'Video pendeknya selalu tular.' },
    { id: 'siti',   name: 'Kak Siti', skill: 'kos',      stars: 1, look: 'casual2_female', seed: 2, bio: 'Kira syiling pun tepat.' },
    { id: 'kumar',  name: 'Kumar',   skill: 'servis',    stars: 2, look: 'casual3_male', seed: 16, bio: 'Bekas pengurus hotel yang sabar.' },
    { id: 'weiling', name: 'Wei Ling', skill: 'kos',     stars: 2, look: 'suit_female', seed: 12, bio: 'Akauntan yang jatuh cinta dengan kopi.' },
    { id: 'hafiz',  name: 'Hafiz',   skill: 'pemasaran', stars: 2, look: 'suit_male', seed: 8, bio: 'Boleh jual ais kepada penguin.' },
    { id: 'aina',   name: 'Aina',    skill: 'servis',    stars: 3, look: 'suit_female', seed: 23, bio: 'Cawangan lamanya menang anugerah.' },
    { id: 'jason',  name: 'Jason',   skill: 'kos',       stars: 3, look: 'suit_male', seed: 13, bio: 'Tahu harga setiap mentol di kedai.' },
    { id: 'priya',  name: 'Priya',   skill: 'pemasaran', stars: 3, look: 'doctor_female_young', seed: 17, bio: 'Pernah penuhkan stadium.' },
    { id: 'zul',    name: 'Zul',     skill: 'kos',       stars: 1, look: 'worker_male', seed: 19, bio: 'Baiki semua benda sendiri.' },
    { id: 'mia',    name: 'Mia',     skill: 'pemasaran', stars: 1, look: 'casual3_female', seed: 11, bio: 'Pelukis papan menu yang cantik.' },
    { id: 'ravi',   name: 'Ravi',    skill: 'servis',    stars: 2, look: 'doctor_male_young', seed: 22, bio: 'Tak pernah nampak dia marah.' },
    { id: 'suraya', name: 'Suraya',  skill: 'pemasaran', stars: 2, look: 'casual_female', seed: 7, bio: 'Kenal semua orang di bandar.' },
    { id: 'chong',  name: 'Uncle Chong', skill: 'kos',   stars: 2, look: 'doctor_male_old', seed: 14, bio: 'Tiga puluh tahun berniaga.' }
  ]
};
