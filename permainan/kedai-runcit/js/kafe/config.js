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

  rent: 45, wage: 50, bills: 15,        // RM a day: shop rent, the cook, power and water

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

  // cost = RM per portion, keeps = days before it spoils (0 = keeps)
  ingredients: [
    { id: 'kopi',   name: 'Serbuk kopi', cost: 0.8, keeps: 0 },
    { id: 'teh',    name: 'Daun teh',    cost: 0.5, keeps: 0 },
    { id: 'susu',   name: 'Susu',        cost: 0.5, keeps: 3 },
    { id: 'roti',   name: 'Roti',        cost: 1.3, keeps: 2 },
    { id: 'telur',  name: 'Telur',       cost: 0.5, keeps: 7 },
    { id: 'beras',  name: 'Beras',       cost: 0.9, keeps: 0 },
    { id: 'sambal', name: 'Sambal',      cost: 1.4, keeps: 3 },
    { id: 'ayam',   name: 'Ayam',        cost: 2.1, keeps: 2 }
  ],

  // ref = the usual price, cook = minutes to make, bands = how much people want it in each part of the day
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
      bands: { pagi: 0.3, tengah: 1.8, petang: 0.5, malam: 1.6 }, weather: { hujan: 1.1 } }
  ],

  // Goals that finish region 2 (the city opens after them, in a later update)
  goals: { rep: 80, profit: 300, days: 5 }
};
