#!/usr/bin/env node
// Renders the article infographics (assets/<name>-infographic.png) in the Bajet MY sticker style.
// Usage: node scripts/build-infographics.js [name ...]   (no name = all)
// Needs playwright-core and Chromium; set CHROME_PATH if Chromium is not found automatically.
const fs = require('fs');
const path = require('path');

const ASSETS = path.join(__dirname, '..', 'assets');
const font = (n) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ASSETS, 'fonts', `${n}.woff2`)).toString('base64');

const css = () => `@font-face{font-family:B;font-weight:500 800;src:url(${font('bricolage-grotesque')})}@font-face{font-family:P;font-weight:400 800;src:url(${font('plus-jakarta-sans')})}
*{box-sizing:border-box;margin:0}body{width:1000px;padding:56px;background:#fff6e5 radial-gradient(#1a1a1a1a 1.4px,transparent 1.4px) 0 0/24px 24px;font:500 23px/1.4 P;color:#1a1a1a}
.tag{display:inline-block;background:#ff8fb1;border:3px solid;border-radius:99px;padding:6px 20px;font:800 20px P;transform:rotate(-2deg)}h1{font:800 60px/1.06 B;letter-spacing:-.02em;margin:22px 0 14px}h1 mark{background:#ffd23f;color:inherit;border:3px solid;border-radius:16px;padding:0 14px;display:inline-block;transform:rotate(-1deg)}
.sub{font-size:25px;margin-bottom:30px}.box{background:#fff;border:3px solid;border-radius:24px;box-shadow:7px 7px 0 #1a1a1a;padding:26px 28px;margin-bottom:28px}.box h2{font:800 27px B;margin-bottom:12px}
.row{display:flex;justify-content:space-between;gap:24px;padding:12px 0;border-top:2px dashed #1a1a1a40;font-size:25px}.box h2+.row,.row:first-child{border:0}.row b{font-weight:800;white-space:nowrap}.row.sum{border-top:3px solid;font-weight:800;font-size:29px;margin-top:4px}
.g{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:22px;margin-bottom:28px}.g>div{border:3px solid;border-radius:22px;box-shadow:6px 6px 0 #1a1a1a;padding:22px}.g small{display:block;font:700 20px P}.g strong{display:block;font:800 44px/1.1 B;margin:6px 0;letter-spacing:-.01em}.g.w strong{font-size:32px}.g p{font-size:21px}
.n{display:flex;gap:20px;align-items:center;padding:12px 0;border-top:2px dashed #1a1a1a40}.box h2+.n,.n:first-child{border:0}.n i{flex:none;width:46px;height:46px;border:3px solid;border-radius:14px;font:800 24px/40px B;text-align:center}.n b{display:block;font:700 25px/1.3 P}.n span{font-size:21px}
.t{display:grid;grid-template-columns:200px 1fr;gap:20px;align-items:center;margin-bottom:18px}.t>b{font:800 25px/1.15 B;border:3px solid;border-radius:18px;padding:16px;text-align:center;box-shadow:4px 4px 0 #1a1a1a}.t>div{background:#fff;border:3px solid;border-radius:18px;padding:16px 22px;box-shadow:4px 4px 0 #1a1a1a}
.bar{display:flex;border:3px solid;border-radius:20px;overflow:hidden;box-shadow:6px 6px 0 #1a1a1a;margin-bottom:28px}.bar div{padding:18px 8px;text-align:center;border-left:3px solid;font-size:20px;font-weight:600}.bar div:first-child{border:0}.bar strong{display:block;font:800 34px/1.15 B}
.h{padding:10px 0}.h p{display:flex;justify-content:space-between;font-size:24px;margin-bottom:6px}.h div{height:26px;border:3px solid;border-radius:99px;overflow:hidden;background:#f3f0ea}.h i{display:block;height:100%;border-right:3px solid}
table{width:100%;border-collapse:collapse;font-size:24px}th{font:700 20px P;text-align:right;padding:6px 0 10px}td{padding:12px 0;border-top:2px dashed #1a1a1a40;text-align:right;font-weight:800}th:first-child,td:first-child{text-align:left;font-weight:500}
.note{background:#1a1a1a;color:#fff;border-radius:20px;padding:22px 26px;font-weight:700;font-size:24px;margin-bottom:26px}.ft{display:flex;justify-content:space-between;align-items:end;gap:30px;font-size:18px}.ft b{font:800 30px B;white-space:nowrap}.ft span{text-align:right}
.y{background:#ffd23f}.gr{background:#5fd39b}.bl{background:#7ab8ff}.pk{background:#ff8fb1}.or{background:#ff9f4a}`;

const C = ['bl', 'gr', 'y', 'pk', 'or'];
const head = (tag, title, sub) => `<span class="tag">${tag}</span><h1>${title}</h1><p class="sub">${sub}</p>`;
const box = (title, body) => `<div class="box"><h2>${title}</h2>${body}</div>`;
const rows = (list, sum) => list.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('') + (sum ? `<div class="row sum"><span>${sum[0]}</span><b>${sum[1]}</b></div>` : '');
const cards = (list, wide) => `<div class="g${wide ? ' w' : ''}" style="--n:${list.length === 4 ? 2 : Math.min(list.length, 3)}">${list.map(([s, b, p, c], i) => `<div class="${c || C[i % 5]}"><small>${s}</small><strong>${b}</strong><p>${p || ''}</p></div>`).join('')}</div>`;
const nums = (list, from = 1) => list.map((x, i) => { const [a, b] = [].concat(x); return `<div class="n"><i class="${C[i % 5]}">${i + from}</i><div><b>${a}</b>${b ? `<span>${b}</span>` : ''}</div></div>`; }).join('');
const steps = (list) => list.map(([a, b], i) => `<div class="t"><b class="${C[(i + 2) % 5]}">${a}</b><div>${b}</div></div>`).join('');
const bar = (list) => `<div class="bar">${list.map(([w, a, b, c]) => `<div class="${c}" style="flex:${w}"><strong>${a}</strong>${b}</div>`).join('')}</div>`;
const hbars = (list, max) => list.map(([a, b, v], i) => `<div class="h"><p><span>${a}</span><b>${b}</b></p><div><i class="${C[i % 5]}" style="width:${(v / max) * 100}%"></i></div></div>`).join('');
const table = (th, trs) => `<table><tr>${th.map((x) => `<th>${x}</th>`).join('')}</tr>${trs.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const note = (s) => `<div class="note">${s}</div>`;
const foot = (s) => `<div class="ft"><b>Bajet MY</b><span>Sumber: ${s}</span></div>`;

const PAGES = {
  'pelepasan-cukai-2026': head('SEBELUM 31 DISEMBER 2026', 'Pelepasan RM2,500 <mark>bukan</mark> dapat balik RM2,500', 'Jimat sebenar bergantung pada kadar cukai korang.')
    + cards([['Kadar 6%', 'RM150', 'jimat'], ['Kadar 11%', 'RM275', 'jimat'], ['Kadar 19%', 'RM475', 'jimat']])
    + box('Duit masih milik korang', rows([['SSPN (simpanan bersih 2026)', 'RM8,000'], ['PRS dan anuiti tertangguh', 'RM3,000']]))
    + box('Semak resit yang dah ada', rows([['Gaya hidup: buku, telefon, internet', 'RM2,500'], ['Sukan dan gim', 'RM1,000'], ['Taska dan tadika berdaftar', 'RM3,000'], ['Perubatan ibu bapa', 'RM8,000'], ['Pelancongan dalam negara', 'RM1,000']]))
    + note('Jangan beli semata-mata untuk jimat cukai. Isi dengan simpanan dahulu.') + foot('LHDN, Borang TP3 (1/2026)'),
  'bap-2027': head('BUKA SEKOLAH 2027', 'BAP naik <mark>RM200</mark>, tapi masuk lepas sekolah buka', 'Bantuan Awal Persekolahan. Beli ikut giliran supaya Januari tak sesak.')
    + cards([['Sekolah buka', '4 Jan', 'semua negeri', 'pk'], ['Agihan Kumpulan A', '10 Jan', 'Kedah, Kelantan, Terengganu', 'y'], ['Agihan Kumpulan B', '11 Jan', 'negeri lain', 'gr']])
    + box('Beli yang mana dulu?', steps([['Sebelum 4 Januari', 'Baju yang muat, kasut, beg dan alat tulis asas'], ['Tunggu BAP', 'Baju helai kedua, baju sukan, beg baru'], ['Selepas Januari', 'Buku tambahan, tuisyen, barang ikut trend']]))
    + note('Semua murid warganegara layak tanpa mengira pendapatan. Diserah tunai di sekolah sehingga 28 Februari.') + foot('Kenyataan KPM, 16 Disember 2026'),
  '2027-garis-masa': head('SIMPAN UNTUK RUJUKAN', '2027: bila duit korang <mark>berubah?</mark>', 'Tak semuanya bermula 1 Januari.')
    + steps([['Januari', '<b>KWSP:</b> Simpanan Asas RM300,000 pada umur 60. <b>BAP:</b> RM200 seorang murid. <b>Rumah pertama:</b> pengecualian duti setem sehingga RM500,000'], ['Sebelum Aidilfitri', '<b>SARA MADANI RM100</b> untuk bukan penerima STR'], ['Mac hingga Mei', '<b>e-Filing</b> untuk pendapatan 2026, pelepasan individu masih RM9,000'], ['Jun', '<b>Gaji minimum RM2,000.</b> Syarikat dengan jualan bawah RM50 juta setahun dikecualikan'], ['Sebelum Merdeka', '<b>SARA MADANI RM100</b> kali kedua'], ['Tuntut pada 2028', '<b>Pelepasan cukai RM12,000</b> untuk pendapatan 2027. PCB bulanan mungkin turun lebih awal']])
    + note('Tarikh bayaran STR Fasa 1 belum disahkan setakat 22 Disember 2026.') + foot('KWSP, KPM, RTM, Berita Harian'),
  ria: head('RANGKA KWSP', 'RIA: tiga sasaran <mark>simpanan persaraan</mark>', 'Diukur pada umur 60, ikut gaya hidup yang korang mahu.')
    + cards([['Asas (2026)', 'RM270,000', 'Keperluan minimum'], ['Mencukupi', 'RM650,000', 'Selesa dan munasabah'], ['Dipertingkatkan', 'RM1.3 juta', 'Lebih terjamin']])
    + box('Sasaran Asas naik setiap tahun', rows([['2026', 'RM270,000'], ['2027', 'RM300,000'], ['2028', 'RM330,000'], ['2029', 'RM360,000'], ['2030', 'RM390,000']])) + foot('KWSP, Rangka Kerja RIA'),
  'bnpl-belia': head('HUTANG BELIA', 'Belia berhutang BNPL <mark>RM2.4 bilion</mark>', 'Pengguna 30 tahun ke bawah, setakat 30 Jun 2026.')
    + cards([['Transaksi separuh pertama 2026', '65.9 juta', 'bernilai RM5.4 bilion'], ['Purata satu transaksi', 'RM82', 'RM5.4 bilion ÷ 65.9 juta', 'y'], ['Tunggakan', 'RM96.8 juta', '4.0% daripada baki', 'pk']], 1)
    + box('Kenapa senang terlepas pandang?', nums([['Setiap satu nampak kecil', 'Beberapa app BNPL serentak, jumlahnya tak nampak'], ['Belia buat hampir 38% transaksi BNPL', 'Dalam seluruh Malaysia'], ['Majoriti masih bayar ikut jadual', 'MOF kata tunggakan terkawal']]))
    + box('Buat ini dulu', nums(['Senaraikan semua BNPL korang', 'Campur jumlah bayaran bulanan', 'Bayar ikut jadual, elak caj lewat'])) + note('Bayaran BNPL dah lebih 10% gaji bersih? Berhenti tambah dulu.') + foot('MOF, jawapan Dewan Rakyat (Okt 2026)'),
  'bajet-2027': head('BELANJAWAN 2027', 'Bajet 2027: apa yang <mark>korang dapat?</mark>', 'RM459.8 bilion, dibentang 9 Oktober 2026.')
    + cards([['Gaji minimum mulai Jun', 'RM2,000', 'naik RM300 sebulan', 'gr'], ['Pelepasan cukai individu', 'RM12,000', 'daripada RM9,000', 'y'], ['STR dan SARA', 'RM16 bilion', 'SARA sehingga RM150 sebulan', 'bl']], 1)
    + box('Bantuan tunai', rows([['Dewasa bukan penerima STR', 'RM100, dua kali'], ['Penjawat awam yang layak', 'RM1,500'], ['Pesara dan veteran', 'RM750']]))
    + box('Lain-lain', nums([['Rumah pertama', 'Duti setem dikecualikan penuh sehingga RM500,000'], ['PTPTN', 'Gaji sehingga RM2,500 boleh tangguh bayaran'], ['Elektrik', 'Had subsidi naik kepada 800kWh sebulan']])) + note('PMKS dengan jualan bawah RM50 juta setahun dikecualikan daripada gaji minimum baharu.') + foot('The Edge, SAYS, Bernama (9 Okt 2026)'),
  'bajet-kkm': head('KKM DAN BAJET', 'Rumah ada, duit ada. <mark>Doktor mana?</mark>', 'Angka KKM sebelum Bajet 2027 dibentang.')
    + cards([['Jumlah kuarters', '21,167', 'unit', 'bl'], ['Kosong tapi elok', '1,606', '7.6% daripada semua unit', 'gr'], ['Rosak', '2,725', '12.9% daripada semua unit', 'pk']])
    + box('Berapa kos membaiki?', rows([['Dibaiki pada 2026', '760 unit'], ['Peruntukan', 'RM34 juta'], ['Lebih kurang seunit', 'RM44,700'], ['Baki, 2027 hingga 2030', '1,965 unit']]))
    + box('Jawatan pula?', nums([['RM500 juta gaji jawatan kosong disekat'], ['18,641 jawatan baharu JPA tak terjejas']])) + note('Soalan yang tinggal: 1,606 unit kosong tu sebenarnya di mana?') + foot('KKM, Dewan Rakyat, CodeBlue (2026)'),
  'myeg-jpj': head('ROADTAX DAN LESEN', 'Kenapa JPJ gantung <mark>MyEG?</mark>', 'Hasil kutipan kerajaan tak diserahkan, 19 Mei hingga 30 September 2026.')
    + cards([['Belum diserahkan', 'RM314 juta', 'kutipan bagi pihak JPJ', 'pk'], ['Tempoh', '135 hari', 'lebih kurang RM2.3 juta sehari', 'y']])
    + box('Apa yang berlaku', nums([['35 notis peringatan dan 4 sesi libat urus'], ['Cek RM231 juta bertarikh 30 September', 'Tak diproses bank atas arahan syarikat'], ['5 Oktober: perkhidmatan digantung'], ['27 Oktober: saman sivil sedang diproses', 'SPRM dan polis turut menyiasat']]))
    + box('Nak renew roadtax?', nums(['App MyJPJ', 'Portal JPJ', 'Kaunter dan kiosk JPJ'])) + note('Hati-hati dengan link "renew roadtax" palsu di WhatsApp dan Facebook.') + foot('mStar, FMT, DagangNews (Okt 2026)'),
  'doktor-pindah': head('KOS PINDAH KERJA', 'Baru kerja, dah perlu <mark>RM3,000</mark>', 'Isu duit di sebalik penempatan doktor ke Sabah dan Sarawak.')
    + cards([['Lantikan tetap UD10', '4,255', 'berkuat kuasa 28 September 2026', 'gr'], ['Tinggalkan KKM', '3,494', 'antara 2019 dan 2023, termasuk 1,109 pakar', 'pk']])
    + box('Contoh kos pindah', rows([['Gaji pokok permulaan UD10', 'RM3,840'], ['Gaji bersih (bujang, 25 tahun)', '≈ RM3,379'], ['Deposit sewa RM1,000 (2+1 bulan)', 'RM3,000']], ['Deposit daripada gaji bersih', '≈ 89%']))
    + box('Dilaporkan doktor sendiri', rows([['Hospital Sri Aman, Sarawak', '6 / 20 lapor diri'], ['PKK Kudat, Sabah', '4 / 17 lapor diri']])) + note('Laporan doktor bukan angka rasmi KKM. Sewa ialah contoh, belum termasuk tiket dan barang.') + foot('KKM, CodeBlue, FMT, Kosmo, MMA, SPA'),
  'gaji-graduan': head('GAJI GRADUAN', 'Graduan, gaji patut <mark>berapa?</mark>', 'Ini yang data DOSM tunjukkan.')
    + cards([['Gaji median graduan 2024', 'RM4,521', 'semua graduan, termasuk berpengalaman', 'gr'], ['Graduan 24 tahun ke bawah', '66.0%', 'kerja di bawah kelayakan', 'pk']])
    + box('Gaji median ikut jenis kerja', hbars([['Kerja mahir', 'RM5,723', 5723], ['Separuh mahir', 'RM2,550', 2550], ['Berkemahiran rendah', 'RM1,990', 1990], ['Gaji minimum semasa', 'RM1,700', 1700]], 5723))
    + box('Yang betul-betul masuk akaun', table(['Bujang, 23 tahun', 'RM1,700', 'RM2,550'], [['KWSP 11%', 'RM187.00', 'RM280.50'], ['PERKESO + SIP', 'RM11.90', 'RM17.85'], ['Gaji bersih', 'RM1,501', 'RM2,252']])) + note('Umur 45 ke atas, kerja bawah kelayakan turun kepada 18.6%. Pengalaman memang membantu.') + foot('DOSM, Statistik Siswazah 2024'),
  'minyak-subsidi': head('HARGA MINYAK', 'Korang bayar RM1.99. <mark>Siapa bayar baki?</mark>', 'Harga 1 hingga 7 Oktober 2026.')
    + cards([['RON95 tanpa subsidi', 'RM4.52', 'seliter', 'pk'], ['Korang bayar', 'RM1.99', 'dengan BUDI95', 'gr'], ['Subsidi', 'RM2.53', 'setiap liter', 'y']])
    + box('Nilai subsidi sebulan', rows([['Guna 160 liter sebulan', '≈ RM405'], ['Guna kuota penuh 300 liter', '≈ RM759']]))
    + box('Kuota BUDI95 pernah berubah', rows([['30 September 2025', '300 liter'], ['1 April 2026', '200 liter'], ['1 September 2026', '300 liter']])) + note('Brent US$102.31 pada 2 Oktober. Bila minyak mahal lama, kuota boleh berubah.') + foot('Kementerian Kewangan, Paul Tan, The Vibes'),
  'pak-man-telo': head('KISAH SKIM PONZI', 'Pak Man Telo: <mark>10% sebulan</mark>, ramai percaya', 'Osman Hamzah dari Taiping. Skim sekitar 1970-an hingga awal 1990-an.')
    + cards([['Pelabur terlibat', '50,000', 'lebih kurang', 'bl'], ['Kerugian dianggar', 'RM90 juta', 'lebih', 'pk'], ['Tunai dirampas', 'RM1.7 juta', 'oleh BNM', 'y']], 1)
    + box('Kira sikit', rows([['Pulangan 10% sebulan', '120% setahun'], ['Labur RM10,000', 'untung RM12,000 setahun']]))
    + box('Tanda yang masih sama hari ini', nums(['Pulangan tinggi dan tetap', 'Kononnya tiada risiko', 'Pelabur awal dibayar lancar', 'Digalakkan bawa orang lain'])) + foot('laporan media, angka berbeza antara sumber'),
  'gig-vs-gaji': head('GIG ATAU MAKAN GAJI', 'Dua-dua RM4,000, tapi <mark>tak sama nilai</mark>', 'Apa yang pekerja bergaji dapat automatik, pekerja gig kena urus sendiri.')
    + box('Beza setahun', table(['', 'Bergaji', 'Gig'], [['KWSP majikan', 'RM6,240', 'RM0*'], ['Cuti sakit dan tahunan', '22 hari', 'Tiada'], ['Nilai 22 hari cuti', '~RM3,385', 'RM0'], ['PERKESO', 'Majikan bantu bayar', '1.25% setiap tugasan']]))
    + cards([['Faedah majikan', 'RM802', 'lebih kurang, setiap bulan', 'gr'], ['Gig perlu dapat', 'RM4,802', 'sebulan untuk setaraf', 'y']]) + note('Itu pun sebelum tolak minyak dan servis kenderaan.') + foot('anggaran kadar minimum. *i-Saraan Plus: padanan sehingga RM600 setahun'),
  'bajet27-fokus': head('SEBELUM BAJET 2027', '10 fokus kerajaan, <mark>untuk poket kita</mark>', 'Hala tuju daripada Kenyataan Pra-Bajet, sebelum angka sebenar diumumkan.')
    + box('Kos sara hidup', nums(['Lindungi rakyat daripada tekanan kos', 'Perlindungan sosial, termasuk pekerja gig', 'Kecilkan jurang wilayah']))
    + box('Pendapatan dan kerja', nums(['Kebajikan pekerja dan gaji munasabah', 'Usahawan tempatan, "Made by Malaysia"', 'Pelaburan dan kerja bernilai tinggi'], 4))
    + box('Perkhidmatan awam', nums(['Pendidikan, kesihatan dan perkhidmatan asas', 'Belanja yang beri nilai terbaik', 'Tadbir urus dan penyampaian perkhidmatan', 'Keselamatan tenaga, makanan, iklim dan siber'], 7)) + foot('Kenyataan Pra-Bajet 2027, MOF (18 Ogos 2026)'),
  'snowball-avalanche': head('BAYAR HUTANG', 'Snowball atau avalanche, <mark>mana lagi laju?</mark>', 'Bayar minimum semua hutang. Bezanya, duit lebih pergi ke mana.')
    + cards([['Snowball', 'Baki paling kecil dulu', 'Menang awal, senang kekal semangat', 'bl'], ['Avalanche', 'Faedah paling tinggi dulu', 'Jimat faedah paling banyak', 'y']], 1)
    + box('Contoh: hutang RM19,000, tambah RM300 sebulan', table(['', 'Snowball', 'Avalanche'], [['Semua hutang habis', '23 bulan', '23 bulan'], ['Jumlah faedah', 'RM2,113', 'RM2,071'], ['Hutang pertama habis', 'Bulan ke-6', 'Bulan ke-13']]))
    + box('Kalau bayar minimum sahaja', rows([['Masa untuk habis', '47 bulan'], ['Jumlah faedah', 'RM3,945']])) + note('Bayaran tambahan lebih penting daripada kaedah. Pilih yang korang boleh teruskan.') + foot('kiraan Bajet MY (angka contoh)'),
  'instalmen-0': head('BELI ANSURAN', 'Instalmen 0% <mark>tak semestinya percuma</mark>', 'Telefon RM3,000, bayar RM250 sebulan, tiada faedah. Betul ke?')
    + box('Contoh andaian 12 bulan', rows([['Harga barang', 'RM3,000'], ['Yuran pemprosesan 3%', 'RM90']], ['Kadar sebenar setahun', '~5.8%']))
    + box('Empat benda yang ramai terlepas', nums([['Yuran pemprosesan', 'Biasanya 2% hingga 8%, ikut tempoh'], ['Terlewat bayar', '0% boleh hilang, kadar kad kredit 15% hingga 18%'], ['Tetap dikira hutang', 'Makan ruang DSR dan gaji bulanan'], ['Harga terasa kecil', 'RM3,000 rasa macam "RM250 je"']])) + note('Tanya dulu: kalau kena bayar RM3,000 tunai hari ini, korang masih nak beli?') + foot('RinggitPlus, BNM, kiraan Bajet MY'),
  'ekonomi-kukuh': head('SUDUT PANDANG', 'Ekonomi kukuh, tapi <mark>kenapa tak rasa?</mark>', 'Angka negara dan poket kita mengukur benda yang berbeza.')
    + cards([['Pertumbuhan', '5.4%', 'suku pertama 2026', 'gr'], ['Pengangguran', '2.9%', 'terendah dalam sedekad', 'bl'], ['Inflasi', '1.6%', 'sederhana', 'y']])
    + box('Kenapa tak rasa?', nums([['Inflasi rendah bukan harga turun', 'Harga masih naik, cuma lebih perlahan'], ['Inflasi ialah purata', 'Bakul belanja korang mungkin naik lebih laju'], ['Pertumbuhan tak diagih sama rata', 'Pelaburan dan eksport tak terus masuk gaji'], ['Ada kerja belum tentu gaji cukup', 'Kos setempat tak diambil kira'], ['Kita ingat harga, bukan peratus', 'Barang harian yang naik lebih terasa']])) + foot('MOF (suku pertama 2026), DOSM'),
  'kos-beli-rumah': head('BELI RUMAH', 'Bukan <mark>deposit 10%</mark> je', 'Contoh rumah RM400,000 dengan pinjaman 90%.')
    + box('Tunai yang perlu ada', rows([['Deposit 10%', 'RM40,000'], ['Duti setem pindah milik', 'RM7,000'], ['Duti setem pinjaman (0.5%)', 'RM1,800'], ['Yuran guaman SPA', 'RM5,400'], ['Yuran guaman pinjaman', 'RM4,860']], ['Jumlah', 'RM59,060']))
    + cards([['Kos selain deposit', 'RM19,060', 'hampir 5% harga rumah', 'pk'], ['Pembeli rumah pertama', 'Jimat RM8,800', 'duti dikecualikan 100% sehingga RM500,000. Mulai 2027, sebahagian hingga RM750,000', 'gr']], 1) + note('Belum termasuk penilaian, insurans dan bayaran lain peguam.') + foot('LHDN, Bajet 2027, SRO 2023'),
  'opr-kekal-275': head('OPR DAN PINJAMAN', 'OPR kekal <mark>2.75%</mark> sampai hujung 2026', 'Diputuskan pada mesyuarat terakhir tahun ini, 5 November 2026.')
    + box('Apa maksudnya untuk korang?', nums([['Pinjaman rumah kadar terapung', 'Ansuran tak berubah disebabkan OPR'], ['Pinjaman peribadi dan sewa beli kereta', 'Kebanyakannya kadar tetap, tak terkesan terus'], ['Simpanan tetap (FD)', 'Cenderung stabil, ikut keputusan setiap bank']]))
    + cards([['Kadar ini sejak', '9 Julai 2025', 'turun daripada 3.00%', 'bl'], ['Mesyuarat seterusnya', '21 Jan 2027', 'keputusan BNM', 'y']], 1) + note('Jangan buat keputusan besar ikut ramalan OPR. Tunggu pengumuman rasmi BNM.') + foot('Bank Negara Malaysia'),
  'ringgit-lemah': head('RINGGIT', 'Ringgit lemah, <mark>poket kita macam mana?</mark>', 'Ringgit bergerak -1.2% sepanjang September 2026.')
    + box('Jadi lebih mahal', nums(['Barang import dan gajet', 'Percutian luar negara', 'Yuran anak belajar di luar negara', 'Beli online dari luar negara']))
    + box('Ada juga yang untung', nums(['Pengeksport dan pekerjanya', 'Pelancongan tempatan', 'Produk tempatan lebih kompetitif']))
    + box('Apa boleh buat', nums(['Tukar mata wang sikit-sikit, bukan sekali gus', 'Tambah penampan dalam bajet luar negara', 'Kuatkan dana kecemasan'])) + note('Ada orang tawar skim forex? Semak dengan SC dan BNM dulu.') + foot('BNM, laporan pasaran September 2026'),
  'b40-m40-t20': head('KUMPULAN PENDAPATAN', 'B40, M40, T20: <mark>korang yang mana?</mark>', 'Ikut pendapatan kasar sebulan satu isi rumah, bukan gaji seorang.')
    + bar([[40, 'B40', 'bawah RM5,860', 'bl'], [40, 'M40', 'RM5,860 hingga RM12,680', 'gr'], [20, 'T20', 'atas RM12,680', 'y']])
    + box('Had berbeza ikut negeri', table(['Negeri', 'B40 jika bawah', 'T20 jika atas'], [['Kuala Lumpur', 'RM9,630', 'RM17,030'], ['Selangor', 'RM9,570', 'RM16,040'], ['Johor', 'RM6,570', 'RM13,560'], ['Pulau Pinang', 'RM6,370', 'RM12,680'], ['Kelantan', 'RM3,520', 'RM7,000']])) + note('Tiada "T40". B40 + M40 + T20 = 100% isi rumah.') + foot('DOSM, Survei Pendapatan Isi Rumah 2024'),
  'pendapatan-sampingan': head('CARI DUIT LEBIH', 'Side income: <mark>orang buat apa?</mark>', 'Enam yang popular di Malaysia sekarang.')
    + box('Pilihan popular', nums([['E-hailing dan penghantaran', 'Grab, InDrive, foodpanda, Lalamove'], ['E-dagang dan dropship', 'Shopee, TikTok Shop, Lazada'], ['Kandungan dan affiliate', 'TikTok Shop Affiliate, live selling'], ['Kerja bebas', 'Reka bentuk, penulisan, laman web'], ['Tuisyen dalam talian', 'Akademik dan kemahiran'], ['Sewa aset', 'Airbnb, GoCar P2P']]))
    + box('Jangan lupa', nums([['Lapor pendapatan kepada LHDN'], ['Carum KWSP sendiri melalui i-Saraan'], ['Daftar PERKESO untuk pekerja sendiri']])) + foot('LHDN, KWSP i-Saraan, PERKESO'),
  'simpanan-emas': head('SIMPAN EMAS', 'Nak simpan emas? <mark>Semak dulu</mark>', 'Empat cara di Malaysia, daripada jongkong hingga digital.')
    + box('Pilihan yang ada', nums([['Emas fizikal', 'Kijang Emas (BNM/Maybank), Public Gold'], ['Akaun emas bank', 'Maybank Islamic Gold Account-i'], ['Program kumpul emas', 'Contoh Public Gold GAP, semak syarat'], ['Platform digital', 'Contoh Bursa Gold Dinar, dari RM10']]))
    + box('Tanya sebelum melabur', nums(['Siapa yang kawal selia produk ini?', 'Emas sebenar, atau sekadar kontrak?', 'Disimpan di mana, siapa audit?'])) + note('Elak produk leveraj tinggi, 5 hingga 10 kali ganda.') + foot('BNM, Maybank, SC Malaysia'),
  'quantum-metal': head('KAJIAN KES', 'Ada perkataan "emas" <mark>tak bermakna selamat</mark>', 'Kes Quantum Metal, dan apa yang pihak berkuasa kata.')
    + box('Apa yang berlaku', nums([['22 Januari 2024', 'BNM: dakwaan syarikat dilesenkan BNM tidak benar'], ['24 Mac 2024', 'SC arah berhenti tawar saham QMEI kepada orang awam'], ['Akhir 2024', 'Petisyen penggulungan atas tunggakan cukai. Januari 2025: dilaporkan dalam proses ditarik balik']]))
    + cards([['Leveraj produk GAE', '5× hingga 10×', 'kerugian turut digandakan', 'pk'], ['Seksyen dilanggar', '212(5)', 'Akta Pasaran Modal dan Perkhidmatan 2007', 'y']], 1) + note('Sebelum labur, semak nama syarikat di laman SC dan BNM.') + foot('SC Malaysia, Bank Negara Malaysia'),
  'scam-cinta': head('SCAM CINTA', 'Lima langkah <mark>sebelum duit hilang</mark>', 'Corak yang sama macam dalam kisah Kak Lina.')
    + box('Macam mana ia berlaku', nums([['Cari sasaran', 'Media sosial atau app dating'], ['Perhatian melampau', 'Mesej dan pujian setiap hari'], ['Alasan tak boleh jumpa', 'Signal teruk, kerja luar negara'], ['Minta duit sikit', 'Kemudian minta lagi'], ['Suruh rahsiakan', 'Supaya tiada siapa sempat tegur']]))
    + cards([['Kes, Januari hingga Mac 2026', '251', 'dilaporkan kepada polis', 'bl'], ['Jumlah kerugian', 'RM6.6 juta', 'lebih', 'pk']]) + note('Dah hantar duit? Hubungi bank dan NSRC di talian 997 segera.') + foot('PDRM melalui New Straits Times'),
  'skim-piramid': head('SKIM PIRAMID', 'Untung dari jualan, <mark>atau dari rekrut?</mark>', 'Tanya satu soalan: duit untuk bayar saya datang dari mana?')
    + cards([['Direct selling sah', 'Untung dari jualan', 'Produk dibeli pelanggan sebenar. Berlesen KPDN', 'gr'], ['Skim piramid', 'Untung dari rekrut', 'Perlu ahli baru sentiasa. Yang bawah rugi', 'pk']], 1)
    + box('Setiap orang cari lima orang', rows([['Peringkat 1', '1 orang'], ['Peringkat 4', '125 orang'], ['Peringkat 9', 'lebih 390,000 orang'], ['Peringkat 13', 'lebih 244 juta orang']]))
    + box('Tanda amaran', nums(['Yuran besar sebelum boleh "berniaga"', 'Latihan fokus rekrut, bukan jual', 'Didesak buat keputusan segera', 'Tiada lesen KPDN'])) + foot('Akta Jualan Langsung dan Skim Anti-Piramid 1993, KPDN'),
  'e-wallet-bnpl': head('BAYAR DIGITAL', 'E-wallet duit korang. <mark>BNPL duit orang</mark>', 'BNPL ialah hutang, bukan diskaun.')
    + cards([['E-wallet', 'Duit yang dah ada', 'Risiko: belanja tanpa rasa', 'gr'], ['BNPL', 'Duit yang belum ada', 'Risiko: caj lewat dan rekod kredit', 'pk']], 1)
    + box('BNPL di Malaysia, separuh pertama 2026', rows([['Pengguna aktif', '9.2 juta'], ['Nilai transaksi', 'RM14.7 bilion'], ['Baki belum dibayar', 'RM6.6 bilion']]))
    + box('Guna dengan bijak', nums(['Boleh bayar penuh sekarang kalau perlu?', 'Guna satu platform BNPL sahaja', 'Tetapkan had top-up bulanan', 'Kira BNPL sebagai hutang dalam bajet'])) + foot('Kementerian Kewangan (Okt 2026)'),
  dsr: head('SEBELUM PINJAM', 'DSR: berapa gaji <mark>habis ke hutang?</mark>', 'Hutang bulanan ÷ pendapatan bersih bulanan × 100%.')
    + cards([['Hutang sebulan', 'RM2,400', 'rumah, kereta, kad', 'pk'], ['Gaji bersih', 'RM6,000', 'sebulan', 'bl'], ['DSR', '40%', 'RM2,400 ÷ RM6,000', 'y']])
    + bar([[30, '&lt; 30%', 'Selesa', 'gr'], [30, '30 hingga 60%', 'Berhati-hati', 'y'], [40, '&gt; 60%', 'Risiko tinggi', 'pk']]) + note('Rujukan am sahaja, bukan jaminan kelulusan. Setiap bank ada kiraan sendiri.') + foot('Bank Negara Malaysia, PIDM'),
  emergency: head('DANA KECEMASAN', 'Berapa bulan <mark>korang boleh tahan?</mark>', 'Kalau gaji berhenti esok. Kira ikut perbelanjaan penting, bukan gaji.')
    + cards([['Belanja penting', 'RM3,200', 'sebulan', 'bl'], ['Sasaran', '6 bulan', 'rujukan PIDM', 'y'], ['Dana kecemasan', 'RM19,200', 'RM3,200 × 6', 'gr']])
    + box('Tak perlu terus enam bulan', steps([['0 bulan', 'Mula dari mana-mana jumlah'], ['3 bulan', 'Titik permulaan yang berguna'], ['6 bulan', 'Sasaran yang lebih selamat']])) + note('Gaji tak tetap atau ramai tanggungan? Sediakan lebih.') + foot('Bank Negara Malaysia, PIDM'),
  ctos: head('REKOD KREDIT', 'CTOS atau CCRIS, <mark>apa bezanya?</mark>', 'Dua rekod berbeza yang bank boleh semak sebelum luluskan pinjaman.')
    + cards([['CCRIS, Bank Negara', 'Rekod, tiada skor', 'Hutang dan bayaran 12 bulan terakhir', 'bl'], ['CTOS, biro swasta', 'Skor 300 hingga 850', 'CCRIS, rekod mahkamah dan bil', 'y']], 1)
    + bar([[35, '300-650', 'Lemah, rendah', 'pk'], [25, '651-696', 'Sederhana', 'y'], [40, '697-850', 'Baik ke atas', 'gr']])
    + box('Apa yang pengaruhi skor', nums(['Bayar tepat masa', 'Jumlah hutang aktif', 'Kekerapan mohon kredit', 'Rekod undang-undang'])) + note('Skor tinggi tak jamin lulus kalau DSR terlalu tinggi.') + foot('Bank Negara Malaysia, CTOS'),
  'kwsp-accounts': head('TIGA AKAUN KWSP', 'Duit KWSP korang <mark>pergi mana?</mark>', 'Caruman bulanan dibahagi tiga secara automatik sejak 11 Mei 2024.')
    + bar([[75, '75%', 'Persaraan', 'bl'], [15, '15%', 'Sejahtera', 'gr'], [10, '10%', 'Fleksibel', 'y']])
    + box('Boleh keluar bila?', steps([['Persaraan', 'Dikunci sehingga umur 55'], ['Sejahtera', 'Rumah, pendidikan, kesihatan, insurans dan haji. Ada syarat'], ['Fleksibel', 'Bila-bila masa']])) + note('Duit yang dikeluarkan tak lagi dapat dividen. Akaun Fleksibel bukan pengganti dana kecemasan.') + foot('KWSP, Penstrukturan Semula Akaun'),
  asb: head('ASAS ASB', 'ASB: <mark>6.00 sen</mark> seunit untuk 2026', 'Tertinggi dalam tujuh tahun. Pada 2025, 5.75 sen.')
    + cards([['Harga seunit', 'RM1.00', 'tetap', 'bl'], ['Agihan 2026', 'RM11.3 bilion', 'jumlah keseluruhan', 'gr'], ['Pemegang unit', '11.9 juta', 'orang', 'y']], 1)
    + box('Pinjam untuk labur ASB?', hbars([['Kadar pinjaman bank (contoh)', '~4.5%', 4.5], ['Agihan ASB 2023', '5.25%', 5.25], ['Agihan ASB 2026', '6.00%', 6]], 7) ) + note('Beza itu tak dijamin. Ansuran tetap kena bayar walaupun dividen jatuh.') + foot('ASNB (17 Disember 2026)'),
  '50-30-20': head('BAJET MUDAH', 'Gaji masuk, <mark>bahagi tiga</mark>', 'Peraturan 50/30/20 untuk pendapatan bersih korang.')
    + bar([[50, '50%', 'Keperluan', 'bl'], [30, '30%', 'Kehendak', 'pk'], [20, '20%', 'Simpanan', 'gr']])
    + box('Contoh gaji bersih RM4,000', rows([['Keperluan: sewa, makanan, utiliti', 'RM2,000'], ['Kehendak: makan luar, hiburan', 'RM1,200'], ['Simpanan dan hutang', 'RM800']]))
    + box('Keperluan atau kehendak?', nums([['Keperluan', 'Kalau tak bayar, jadi masalah serius'], ['Kehendak', 'Buat hidup selesa, tapi boleh ditangguh']])) + note('Ini titik permulaan, bukan hukum tetap. Ubah ikut kos sara hidup korang.') + foot('Bank Negara Malaysia'),
  pidm: head('SIMPANAN BANK', 'Kaunter sama, <mark>perlindungan lain</mark>', 'PIDM melindungi jenis produk, bukan semua yang dijual di bank.')
    + cards([['Had perlindungan', 'RM250,000', 'setiap orang, setiap bank ahli', 'y'], ['Kos dan pendaftaran', 'Percuma', 'automatik, tak perlu daftar', 'gr']], 1)
    + box('Dilindungi', nums(['Akaun simpanan dan semasa', 'Deposit tetap (FD)', 'Deposit Islam, had berasingan']))
    + box('Tidak dilindungi', nums(['Unit trust, saham dan akaun pelaburan', 'Akaun emas dan perak', 'Bitcoin dan kripto lain'])) + note('Tanya dulu: ini deposit atau pelaburan?') + foot('PIDM'),
  'ke-mana-gaji': head('SEMAK PENYATA', 'Gaji RM2,560, <mark>tinggal RM40</mark>', 'Contoh Aiman, orang bujang yang ada kereta.')
    + bar([[74, 'RM1,900', 'Wajib', 'bl'], [24, 'RM620', 'Tak perasan', 'pk']])
    + box('RM620 yang hilang', table(['', 'Bulan lepas', 'Bulan ni'], [['Food delivery', 'RM312', 'RM90'], ['Langganan app', 'RM68', 'RM28'], ['Top-up e-wallet', 'RM240', 'RM120'], ['Jumlah', 'RM620', 'RM238']]))
    + box('Tiga langkah, satu malam', nums(['Muat turun penyata bank dan e-wallet', 'Tanda dua warna: wajib dan boleh kawal', 'Jumlahkan yang boleh kawal'])) + note('Simpan pada hari gaji masuk, bukan hujung bulan.') + foot('contoh kiraan Bajet MY'),
  'faham-hutang': head('SEBELUM PINJAM', '5% boleh lebih mahal <mark>daripada 8%</mark>', 'Dua tawaran untuk pinjaman RM10,000, dua-dua lima tahun.')
    + box('Bandingkan betul-betul', table(['', 'Tawaran A', 'Tawaran B'], [['Kadar diiklankan', '5% flat', '8% baki berkurangan'], ['Tempoh', '5 tahun', '5 tahun'], ['Ansuran sebulan', 'RM208', 'RM203'], ['Jumlah dibayar', 'RM12,500', 'RM12,166'], ['Kadar sebenar', '~9.2%', '8%']]))
    + cards([['Tawaran A lebih mahal', 'RM334', 'walaupun kadar nampak lebih rendah', 'pk'], ['Mulai 1 Januari 2027', 'Tiada kadar flat', 'untuk pembiayaan peribadi baharu', 'gr']], 1) + note('Tanya kadar efektif setahun, dan jumlah semua sampai habis bayar.') + foot('BNM, kiraan contoh Bajet MY'),
  'jumpa-duit': head('JUMPA DUIT TERCICIR', 'Boleh <mark>simpan</mark> ke?', 'Kutip untuk pulangkan, tak salah. Guna macam duit sendiri, boleh jadi kesalahan.')
    + box('Buat ini dulu', nums([['Kira dengan seorang saksi', 'Catat jumlah, tempat dan masa'], ['Tanya orang sekitar', 'Jangan sebut jumlahnya. Biar tuannya yang beritahu'], ['Semak CCTV cepat-cepat', 'Rakaman lama boleh terpadam'], ['Tuannya tak dijumpai?', 'Serahkan di balai polis, dan minta salinan laporan']]))
    + note('Kalau disabitkan: penjara enam bulan hingga lima tahun, sebatan, dan boleh didenda.') + foot('Kanun Keseksaan, Seksyen 403'),
  'tunai-di-rumah': head('SIMPAN DI MANA?', 'Duit <mark>di rumah</mark> atau di bank?', 'Tunai di rumah cepat dicapai. Tapi kalau rumah terbakar, semuanya boleh hilang.')
    + box('Kalau jadi ini', table(['', 'Di rumah', 'Di bank'], [['Kebakaran atau banjir', 'Boleh hilang', 'Selamat'], ['Rumah dipecah masuk', 'Boleh hilang', 'Selamat'], ['Bank gagal', 'Tak terjejas', 'Dilindungi hingga RM250,000']]))
    + box('Contoh bahagikan RM20,000', rows([['Tunai di rumah, seminggu belanja', 'RM600'], ['Akaun simpanan, untuk kecemasan', 'RM6,600'], ['Simpanan tetap, untuk anak belajar', 'RM12,800']], ['Jumlah', 'RM20,000']))
    + note('Duit dah terbakar? Jangan buang. Bawa ke bank dulu.') + foot('PIDM, New Straits Times. Contoh untuk belanja RM2,400 sebulan'),
  'resit-palsu': head('UNTUK PENIAGA', 'Resit ada. <mark>Duit ada ke?</mark>', 'Resit di telefon pelanggan cuma gambar, dan gambar boleh diedit.')
    + box('Mana satu bukti duit dah masuk?', rows([['Resit di telefon pelanggan', 'Bukan bukti'], ['Notifikasi "request for money"', 'Bukan bayaran'], ['Bunyi soundbox kedai', 'Bukti'], ['Rekod dalam akaun kedai', 'Bukti']]))
    + box('Berapa kena jual untuk tampung rugi?', rows([['Rugi', 'RM780'], ['Untung kasar (contoh)', '10%']], ['Kena jual', 'RM7,800']))
    + note('Duit masuk dulu, baru barang keluar.') + foot('The Vibes, RinggitPlus'),
  'simpan-beli-rumah': head('SIMPAN SIKIT-SIKIT', 'Berapa lama nak kumpul <mark>RM72,500?</mark>', 'Harga rumah Kak Salmah. Belum masuk faedah atau dividen.')
    + cards([['RM200 sebulan', '30 tahun', 'dan 3 bulan'], ['RM300 sebulan', '20 tahun', 'dan 2 bulan'], ['RM500 sebulan', '12 tahun', 'dan 1 bulan'], ['RM1,000 sebulan', '6 tahun', 'dan 1 bulan']])
    + box('Tak mampu RM500? Naikkan setiap tahun', rows([['Tahun 1', 'RM100 sebulan'], ['Tahun 2', 'RM150 sebulan'], ['Tahun 3', 'RM200 sebulan'], ['Tahun 4', 'RM250 sebulan'], ['Tahun 5', 'RM300 sebulan']], ['Lepas 5 tahun', 'RM12,000']))
    + foot('The Star, kiraan sendiri'),
  'lindungi-mak-ayah': head('JAGA DUIT MAK AYAH', 'Dia tergesa-gesa. <mark>Kenapa?</mark>', 'Satu tanda tak semestinya scam. Dua atau tiga serentak, telefon keluarga dulu.')
    + box('Empat tanda bahaya', nums([['Nak keluarkan duit hari tu juga', 'Walaupun simpanan tetap belum matang'], ['Tak boleh terangkan sebab', 'Jawapannya tak jelas bila ditanya'], ['Nak pecahkan duit ke beberapa akaun', 'Lebih-lebih lagi di bank yang lain'], ['Asyik balas mesej, nampak takut', 'Mungkin ada orang bagi arahan']]))
    + box('Sediakan minggu ni', rows([['Nombor keluarga untuk bank telefon', 'Dua orang'], ['Simpanan besar', 'Kunci'], ['Had pindahan harian', 'Rendahkan']]))
    + note('Duit dah terkeluar? Telefon 997 segera. Talian ni buka 24 jam.') + foot('The Star, ABM'),
  'masuk-kolej': head('ANAK DAPAT TAWARAN', 'Berapa duit perlu ada <mark>minggu pertama?</mark>', 'Contoh untuk seorang pelajar yang tinggal di asrama. Angka korang mungkin lain.')
    + box('Contoh kos', rows([['Yuran pendaftaran', 'RM1,000'], ['Laptop terpakai', 'RM1,500'], ['Barang bilik dan baju', 'RM300'], ['Tambang', 'RM200'], ['Belanja bulan pertama', 'RM500']], ['Jumlah', 'RM3,500']))
    + box('Semak dulu sebelum jual barang', nums([['Wang pendahuluan PTPTN, RM1,500', 'Universiti awam dan politeknik, keluarga penerima STR'], ['Program Sulung', 'Anak pertama masuk universiti awam, keluarga B40 atau eKasih'], ['Zakat dan yayasan negeri', 'Mohon sebaik saja dapat surat tawaran']]))
    + note('Tak cukup duit? Jangan tolak tawaran. Daftar dulu, lepas tu minta bantuan universiti.') + foot('The Star, RTM, Kosmo!'),
  akpk: head('KISAH FARIQ', 'Bayaran turun jadi <mark>RM2,800</mark> sebulan', 'Hutang RM300,000 disusun semula melalui AKPK. Hutang tu tak dihapuskan.')
    + box('Bayaran sebulan', hbars([['Sebelum', 'hampir RM10,000', 10000], ['Selepas, untuk 10 tahun', 'RM2,800', 2800]], 10000))
    + box('Apa yang kena korbankan', rows([['Kad kredit', 'Tak boleh guna'], ['Pinjaman kereta atau rumah baru', 'Tak boleh mohon'], ['Rekod CCRIS', 'Terkesan']]))
    + box('Siapa boleh mohon?', nums(['Belum diisytihar muflis', 'Masih ada baki gaji lepas belanja asas', 'Jumlah hutang tak lebih RM5 juta', 'Tindakan mahkamah belum peringkat akhir']))
    + note('Khidmat AKPK percuma. Jangan bayar sesiapa untuk uruskan permohonan.') + foot('SAYS, AKPK, RinggitPlus'),
  'akaun-keldai': head('AKAUN KELDAI', 'Upah RM30. <mark>Nama korang</mark> yang kena.', 'Scammer guna akaun orang lain supaya nama dia tak dijejak.')
    + box('Macam mana ia jadi', nums([['Korang serahkan akaun', 'Untuk upah, sewa, atau syarat pinjaman'], ['Duit mangsa masuk ke akaun tu', 'Terus dipindahkan ke tempat lain'], ['Mangsa buat laporan polis', 'Nombor akaun yang dia ada ialah akaun korang']]))
    + box('Hukuman kalau serahkan akaun', rows([['Penjara', '1 hingga 7 tahun'], ['Denda', 'RM10,000 hingga RM100,000']]))
    + box('Dah terbagi?', nums(['Telefon bank, minta sekat akaun', 'Buat laporan polis, bawa chat dan iklan', 'Jangan sentuh duit yang masuk']))
    + note('Mahkamah boleh kenakan penjara, denda, atau kedua-duanya.') + foot('Berita Harian, Low &amp; Partners (Seksyen 424B)'),
  'semak-tuan-rumah': head('SEBELUM BAYAR DEPOSIT SEWA', 'Dia <mark>memang tuan rumah</mark> ke?', 'Orang yang boleh buka pintu rumah tak semestinya pemilik. Semak empat benda ni dulu.')
    + box('Semak sebelum bayar', nums([['Nama pada geran atau bil cukai taksiran', 'Mesti sama dengan nama pada MyKad dia'], ['Nombor REN, kalau dia ejen', 'Cari di laman LPPEH, status mesti aktif'], ['Nama pada akaun bank', 'Sama dengan pemilik atau agensi, dan semak di Semak Mule'], ['Rumah dan perjanjian', 'Tengok rumah dan tandatangan dulu, baru bayar']]))
    + note('Dia marah atau suruh cepat bayar? Jangan bayar.') + foot('The Star, Utusan Malaysia, PDRM'),
  'guna-nama': head('SEBELUM BAGI NAMA', 'Nama korang, <mark>hutang korang</mark>', 'Walaupun orang lain yang pandu kereta tu.')
    + box('Kereta dilelong, hutang belum tentu habis', rows([['Baki pinjaman', 'RM80,000'], ['Kos tarik dan lelong', 'RM2,000'], ['Kereta dijual lelong', '- RM65,000']], ['Masih kena bayar', 'RM17,000']))
    + box('Dah terlanjur bagi nama?', nums([['Semak dengan bank setiap bulan', 'Jangan tunggu dia beritahu'], ['Dia bayar korang, korang bayar bank', 'Baru nampak bila dia lambat'], ['Telefon bank awal', 'Sebaik saja satu bayaran tertinggal'], ['Pergi AKPK', 'Khidmat kaunseling percuma']]))
    + note('Kalau dia berhenti bayar esok, korang mampu bayar semuanya sendiri?') + foot('SAYS, NCCC. Angka lelong ialah contoh'),
  'fail-apk': head('KAD JEMPUTAN PALSU', 'Kad kahwin <mark>tak perlu install</mark>', 'Fail .apk ialah aplikasi, walaupun nombor yang hantar tu korang kenal.')
    + cards([['Kad sebenar', '.jpg .png', 'gambar, terus nampak', 'gr'], ['Bukan kad', '.apk', 'minta korang install', 'pk']], 1)
    + box('Dah terlanjur install?', nums([['Mod pesawat', 'Pastikan WiFi pun tertutup'], ['Telefon bank', 'Guna telefon lain, minta sekat akaun'], ['Telefon 997', 'NSRC, 24 jam setiap hari'], ['Beritahu semua kenalan', 'Jangan buka fail daripada nombor korang'], ['Factory reset paling akhir', 'Selepas laporan dibuat, bukan sebelum']]))
    + note('Kalau telefon tanya nak benarkan ke tak, berhenti dan tanya orang dulu.') + foot('Polis Selangor, NSRC, Polis Singapura'),
  'semak-scam': head('SEBELUM HANTAR DUIT', 'Tiada dalam senarai amaran <mark>belum tentu selamat</mark>', 'Scammer boleh guna nama baru, atau pinjam nama syarikat sebenar.')
    + box('Tiga semakan', nums([['Semak lesen', 'Investment Checker, Suruhanjaya Sekuriti'], ['Hubungi syarikat sendiri', 'Guna nombor di laman rasmi, bukan dalam mesej'], ['Semak akaun penerima', 'Semak Mule PDRM. Akaun peribadi? Berhenti']]))
    + cards([['Kes pada 2025', '66,204', 'naik 87%', 'bl'], ['Kerugian 2025', 'RM2.97 bilion', 'scam dalam talian', 'pk']], 1)
    + note('Dah terlanjur? Telefon 997 segera, 24 jam setiap hari.') + foot('SC Malaysia, PDRM, NSRC'),
  'mula-awal': head('PERSARAAN', 'RM100 boleh <mark>kalahkan RM200</mark>', 'Dua-dua simpan sampai umur 60, andaian pulangan 5% setahun.')
    + box('Siapa dapat lebih?', table(['', 'Dina', 'Kak Mas'], [['Mula umur', '25', '40'], ['Simpan sebulan', 'RM100', 'RM200'], ['Duit sendiri', 'RM42,000', 'RM48,000'], ['Pada umur 60', '~RM113,600', '~RM82,200']]))
    + box('Simpanan Asas KWSP pada umur 60', rows([['2026', 'RM270,000'], ['2027', 'RM300,000'], ['2030', 'RM390,000']])) + note('RM390,000 selama 20 tahun bersamaan RM1,625 sebulan.') + foot('KWSP (RIA), kiraan contoh Bajet MY'),
};

function chromium() {
  for (const m of ['playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright-core']) {
    try { return require(m).chromium; } catch (e) { /* try the next one */ }
  }
  throw new Error('playwright-core is not installed');
}

(async () => {
  const want = process.argv.slice(2);
  const unknown = want.filter((n) => !PAGES[n]);
  if (unknown.length) throw new Error(`Unknown infographic: ${unknown.join(', ')}`);
  const names = want.length ? want : Object.keys(PAGES);
  const browser = await chromium().launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const style = css();
  const queue = [...names];
  const work = async () => {
    for (let n; (n = queue.shift());) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>${style}</style>${PAGES[n]}`);
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.slice(0, 40)));
      if (wide.length) console.warn(`${n}: text too wide: ${wide.join(' | ')}`);
      await page.screenshot({ path: path.join(ASSETS, `${n}-infographic.png`), fullPage: true });
      await page.close();
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  await browser.close();
  console.log(`${names.length} infographic(s) written.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
