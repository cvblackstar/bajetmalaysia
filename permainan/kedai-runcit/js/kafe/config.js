// Region 2, the cafe: all tunable data lives here. Region 1's numbers stay in js/config.js.
window.KR = window.KR || {};

KR.kafeConfig = {
  version: 1,
  saveKey: 'kedaiRuncit.kafe.v1',
  openCost: 5000,        // paid from the grocery shop; the same for every player
  startCash: 1500,       // what is left of it after the renovation
  shopAllowance: 30,     // RM a day sent by the grocery shop's manager
  rescue: { below: 60, amount: 200 },   // the shop helps out if the cafe runs out of cash (adds to what must be earned back)
  startRep: 50,

  openHour: 8, closeHour: 22,           // last customers walk in half an hour before closing
  hourMs: 12000,         // playback length of an hour at x1 speed
  menuMax: 6,

  rent: 45, wage: 50, bills: 15,        // RM a day: shop rent, the first cook, power and water

  // Customers an hour for each part of the day, before the multipliers below.
  bands: [
    { id: 'pagi',   from: 8,    to: 10.5, rate: 6.5 },
    { id: 'pagi',   from: 10.5, to: 12,   rate: 2.5 },
    { id: 'tengah', from: 12,   to: 14,   rate: 7.5 },
    { id: 'petang', from: 14,   to: 16,   rate: 2.5 },
    { id: 'petang', from: 16,   to: 18.5, rate: 5.5 },
    { id: 'malam',  from: 18.5, to: 21.5, rate: 3 }
  ],
  repTraffic: { min: 0.45, scale: 1.1, power: 1.5 },   // reputation 50 = about 0.84x, 100 = 1.55x
  dayTraffic: [0.95, 0.95, 1, 1, 1.05, 1.2, 1.15],     // Isnin to Ahad
  weatherTraffic: { panas: 1, cerah: 1.08, mendung: 1, hujan: 0.85, ribut: 0.6 },

  // Minutes of game time
  time: { enter: 7, order: 2, toSeat: 6, eat: [35, 60], leave: 8, patience: 18, seatWait: 6 },
  lineMax: 6,            // people waiting to order; anyone else walks on
  takeaway: 0.25,        // share of customers who take it away
  drinkWithFood: 0.6,    // share of food customers who add a drink
  // What a customer is ready to pay, as a share of the usual price: from + random * spread.
  willing: { from: 0.95, spread: 0.5, repBonus: 0.1 },
  // Reputation per customer
  // (good service counts for less the higher it already is: see `ceiling`)
  rep: { good: 0.12, ok: 0.03, slow: -0.2, goodWait: 13, okWait: 24, value: 0.4, out: -0.2, pricey: -0.12, queue: -0.25, dayMax: 5, ceiling: 110 },

  startTables: 3, maxTables: 10, tablePrice: 250,      // 2 seats each

  // Staff: pay `hire` once, then the wage every day until they are let go. One cook is always there.
  staff: [
    { id: 'barista', name: 'Barista', hire: 150, wage: 55, desc: 'Buat semua minuman, jadi tukang masak fokus pada makanan.' },
    { id: 'pelayan', name: 'Pelayan', hire: 150, wage: 45, desc: 'Ambil pesanan lebih laju dan kemas meja cepat.' },
    { id: 'tukang2', name: 'Tukang Masak Kedua', hire: 300, wage: 70, desc: 'Dua hidangan dimasak serentak. Buka Set Makan Tengah Hari.' }
  ],
  waiter: { order: 1.2, eat: 0.85 },

  // Equipment and comforts, bought once. Effects, all optional:
  //   traffic multiplies visitors (hot: on hot days only; bands: in those parts of the day only)
  //   eat multiplies how long people stay, patience adds minutes, good multiplies reputation gained
  gear: [
    { id: 'papan',    name: 'Papan Tanda Neon',  price: 700, traffic: 1.08, desc: 'Lebih ramai orang lalu nampak kafe.' },
    { id: 'espresso', name: 'Mesin Espresso',    price: 1100, desc: 'Buka Latte.' },
    { id: 'ais',      name: 'Mesin Ais',         price: 700, desc: 'Buka Ais Kopi, laris masa panas.' },
    { id: 'gril',     name: 'Pemanggang',        price: 1900, desc: 'Buka Burger Ayam dan Pancake.' },
    { id: 'ketuhar',  name: 'Ketuhar',           price: 1500, desc: 'Buka Croissant dan Kek Slice.' },
    { id: 'wifi',     name: 'WiFi Percuma',      price: 500, bands: { petang: 1.25, malam: 1.15 }, eat: 1.1, desc: 'Pelajar datang petang dan malam, tapi duduk lama sikit.' },
    { id: 'aircond',  name: 'Penghawa Dingin',   price: 1200, hot: 1.15, patience: 5, desc: 'Orang lebih sabar menunggu, dan lebih ramai masuk masa panas.' },
    { id: 'hiasan',   name: 'Hiasan Cantik',     price: 900, good: 1.35, desc: 'Pelanggan lebih gembira, reputasi naik lebih laju.' }
  ],

  // The tauke's own hands: buttons during the day. uses = times a day.
  help: {
    bantu: { uses: 3, minutes: 45, tillSlower: 1.4 },     // cooks alongside the cook; the till slows down
    kuih:  { uses: 2, cost: 12, minutes: 9 }              // free kuih: everyone waiting forgets `minutes` of the wait
  },

  // A set of one dish and one drink at a discount: more people add the drink.
  combo: { offs: [0.1, 0.2], take: { '0.1': 0.8, '0.2': 0.95 } },

  // cost = RM per portion, keeps = days before it spoils (0 = keeps)
  ingredients: [
    { id: 'kopi',   name: 'Serbuk kopi', cost: 0.8, keeps: 0 },
    { id: 'teh',    name: 'Daun teh',    cost: 0.5, keeps: 0 },
    { id: 'susu',   name: 'Susu',        cost: 0.5, keeps: 3 },
    { id: 'roti',   name: 'Roti',        cost: 1.3, keeps: 2 },
    { id: 'telur',  name: 'Telur',       cost: 0.5, keeps: 7 },
    { id: 'beras',  name: 'Beras',       cost: 0.9, keeps: 0 },
    { id: 'sambal', name: 'Sambal',      cost: 1.4, keeps: 3 },
    { id: 'ayam',   name: 'Ayam',        cost: 2.1, keeps: 2 },
    { id: 'ais',    name: 'Ais',         cost: 0.2, keeps: 1 },
    { id: 'sayur',  name: 'Sayur',       cost: 0.8, keeps: 2 },
    { id: 'tepung', name: 'Tepung',      cost: 0.9, keeps: 0 },
    { id: 'mentega', name: 'Mentega',    cost: 1.2, keeps: 7 }
  ],

  // ref = the usual price, cook = minutes to make, bands = how much people want it in each part of the day,
  // needs = the equipment or staff that unlocks it
  dishes: [
    { id: 'kopio',      name: 'Kopi O',              kind: 'drink', ref: 2.5, cook: 2, uses: ['kopi'],
      bands: { pagi: 1.4, tengah: 0.6, petang: 1.2, malam: 0.8 }, weather: { panas: 0.7, hujan: 1.3, ribut: 1.3 } },
    { id: 'tehtarik',   name: 'Teh Tarik',           kind: 'drink', ref: 3,   cook: 3, uses: ['teh', 'susu'],
      bands: { pagi: 1, tengah: 1, petang: 1.4, malam: 1.3 }, weather: {} },
    { id: 'rotibakar',  name: 'Roti Bakar & Telur',  kind: 'food',  ref: 5,   cook: 5, uses: ['roti', 'telur'],
      bands: { pagi: 1.5, tengah: 0.4, petang: 1.5, malam: 0.6 }, weather: {} },
    { id: 'nasilemak',  name: 'Nasi Lemak',          kind: 'food',  ref: 7,   cook: 4, uses: ['beras', 'sambal', 'telur'],
      bands: { pagi: 1.8, tengah: 1.2, petang: 0.4, malam: 0.8 }, weather: {} },
    { id: 'nasigoreng', name: 'Nasi Goreng',         kind: 'food',  ref: 9,   cook: 7, uses: ['beras', 'ayam', 'telur'],
      bands: { pagi: 0.3, tengah: 1.8, petang: 0.5, malam: 1.6 }, weather: { hujan: 1.1 } },
    { id: 'latte',      name: 'Latte',               kind: 'drink', ref: 8,   cook: 3, uses: ['kopi', 'susu'], needs: 'espresso',
      bands: { pagi: 1.2, tengah: 0.7, petang: 1.6, malam: 0.7 }, weather: { hujan: 1.3, ribut: 1.3 } },
    { id: 'aiskopi',    name: 'Ais Kopi',            kind: 'drink', ref: 6.5, cook: 2, uses: ['kopi', 'susu', 'ais'], needs: 'ais',
      bands: { pagi: 0.7, tengah: 1.4, petang: 1.4, malam: 0.8 }, weather: { panas: 1.9, cerah: 1.2, hujan: 0.4, ribut: 0.3 } },
    { id: 'burger',     name: 'Burger Ayam',         kind: 'food',  ref: 12,  cook: 8, uses: ['roti', 'ayam', 'sayur'], needs: 'gril',
      bands: { pagi: 0.2, tengah: 1.5, petang: 0.8, malam: 1.9 }, weather: {} },
    { id: 'pancake',    name: 'Pancake',             kind: 'food',  ref: 9,   cook: 6, uses: ['tepung', 'telur', 'susu'], needs: 'gril',
      bands: { pagi: 1.3, tengah: 0.4, petang: 1.5, malam: 0.6 }, weather: {} },
    { id: 'croissant',  name: 'Croissant',           kind: 'food',  ref: 6.5, cook: 3, uses: ['tepung', 'mentega'], needs: 'ketuhar',
      bands: { pagi: 1.5, tengah: 0.4, petang: 1.3, malam: 0.4 }, weather: {} },
    { id: 'kek',        name: 'Kek Slice',           kind: 'food',  ref: 9.5, cook: 2, uses: ['tepung', 'mentega', 'telur'], needs: 'ketuhar',
      bands: { pagi: 0.4, tengah: 0.6, petang: 1.9, malam: 1.1 }, weather: {} },
    { id: 'set',        name: 'Set Makan Tengah Hari', kind: 'food', ref: 15, cook: 9, uses: ['beras', 'ayam', 'sayur'], needs: 'tukang2',
      bands: { pagi: 0.05, tengah: 2.4, petang: 0.3, malam: 1 }, weather: {} }
  ],

  // Regulars come most days for one thing. Served in time = a heart; five hearts and they bring a friend.
  regulars: [
    { id: 'ali',    name: 'Pak Ali',   item: 'kopio',      hour: 8.4,  look: 'casual2_male', seed: 5 },
    { id: 'salmah', name: 'Mak Salmah', item: 'nasilemak', hour: 9.2,  look: 'casual2_female', seed: 5 },
    { id: 'ros',    name: 'Kak Ros',   item: 'rotibakar',  hour: 16.6, look: 'casual_female', seed: 8 },
    { id: 'amin',   name: 'Amin',      item: 'nasigoreng', hour: 13,   look: 'worker_male', seed: 4 },
    { id: 'mei',    name: 'Mei Ling',  item: 'latte',      hour: 10,   look: 'suit_female', seed: 12 },
    { id: 'raju',   name: 'Raju',      item: 'kek',        hour: 17.2, look: 'casual3_male', seed: 16 }
  ],
  regular: { visit: 0.85, start: 2, max: 5, wait: 22, gift: 60 },
  // A food critic turns up now and then once the cafe has a name. Quick service matters more than usual.
  critic: { rep: 60, chance: 0.14, wait: 13, good: 3, bad: -2 },

  // Things that happen. Numbers multiply: traffic, bands (part of the day), cost (one ingredient). rep is added at night.
  eventChance: 0.24, offerChance: 0.34,
  events: {
    blogger: { name: 'Blogger Makanan', days: 1, traffic: 1.25, rep: 2, desc: 'Seorang blogger tulis tentang kafe korang. Lebih ramai datang hari ini.' },
    exam:    { name: 'Minggu Peperiksaan', days: 6, bands: { petang: 1.3, malam: 1.4 }, desc: 'Pelajar cari tempat belajar. Petang dan malam lebih sibuk sepanjang minggu.' },
    bola:    { name: 'Malam Bola', days: 1, bands: { malam: 2 }, desc: 'Perlawanan besar malam ini. Orang ramai cari makan malam.' },
    ayam:    { name: 'Ayam Murah', days: 3, cost: { ayam: 0.6 }, desc: 'Harga ayam turun 40% selama 3 hari.' },
    susu:    { name: 'Bekalan Susu Kurang', days: 3, cost: { susu: 1.8 }, desc: 'Harga susu naik 80% selama 3 hari.' },
    pasar:   { name: 'Pasar Pagi', days: 1, bands: { pagi: 1.7 }, desc: 'Ada pasar pagi di depan kafe. Sarapan akan sibuk.' },
    cuti:    { name: 'Cuti Umum', days: 1, traffic: 1.2, desc: 'Cuti umum! Keluarga keluar makan sepanjang hari.' }
  },
  // Offers need an answer before opening.
  offers: {
    katering: { weight: 3, name: 'Tempahan Katering', portions: [10, 20], price: 0.95, by: 240, late: 0.5, failRep: -3, okRep: 1.5 },
    muzik:    { weight: 1.2, name: 'Pemuzik Jalanan', cost: 70, bands: { malam: 1.7 } },
    kelas:    { weight: 1.2, name: 'Kelas Melukis', pay: 110, seats: 4, from: 360, to: 480 },
    pembekal: { weight: 1.2, name: 'Tawaran Pembekal', portions: 40, price: 0.5 }
  },
  challengeReward: [25, 45],

  // Goals that finish region 2 and open the city (region 3)
  goals: { rep: 80, profit: 500, days: 5 }
};
