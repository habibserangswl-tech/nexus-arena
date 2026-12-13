/* =====================================================================
   NEXUS ARENA — script.js
   Daftar isi:
   1. Data (game, turnamen, tim, pertandingan, event tiket)
   2. Helper (format, storage, template)
   3. Auth simulasi (LocalStorage)
   4. UI global (navbar, footer, toast, countdown, reveal)
   5. Komponen kartu
   6. Halaman: Beranda, Turnamen, Jadwal, Peserta, Pendaftaran, Tiket, Masuk
   7. Router
   Catatan: tanggal dibuat RELATIF terhadap hari ini supaya demo selalu
   terlihat "hidup" (ada match live, countdown berjalan, dsb).
   ===================================================================== */
(function ($) {
  'use strict';

  /* =================================================================
     1. DATA
     ================================================================= */
  const IMG = 'assets/images/';
  const TZ = 'Asia/Jakarta';
  const NOW = Date.now();
  const HOUR_BASE = Math.floor(NOW / 36e5) * 36e5;

  // Konfigurasi tiap game: logo, ukuran tim, aturan format ID pemain
  const GAMES = {
    mlbb: { name: 'Mobile Legends', short: 'MLBB', mode: '5v5 MOBA', logo: IMG + 'mobile-legends.png', glow: 'rgba(59,130,246,.40)', min: 5, max: 6, idLabel: 'ID Mobile Legends', idHint: 'Contoh: 123456789 (1234)', idRe: /^\d{6,12}(\s?\(\d{3,5}\))?$/ },
    valorant: { name: 'Valorant', short: 'VAL', mode: '5v5 Tactical FPS', logo: IMG + 'valorant.png', glow: 'rgba(255,70,85,.42)', min: 5, max: 6, idLabel: 'Riot ID', idHint: 'Contoh: NamaKamu#TAG', idRe: /^.{3,16}#[A-Za-z0-9]{3,5}$/ },
    freefire: { name: 'Free Fire', short: 'FF', mode: '4v4 Clash Squad', logo: IMG + 'free-fire.png', glow: 'rgba(245,158,11,.40)', min: 4, max: 5, idLabel: 'UID Free Fire', idHint: '8–12 digit angka', idRe: /^\d{8,12}$/ },
    pubgm: { name: 'PUBG Mobile', short: 'PUBGM', mode: '4v4 Team Deathmatch', logo: IMG + 'pubg-mobile.png', glow: 'rgba(234,179,8,.32)', min: 4, max: 5, idLabel: 'ID Karakter PUBG Mobile', idHint: '8–12 digit angka', idRe: /^\d{8,12}$/ },
    efootball: { name: 'eFootball', short: 'EFB', mode: '2v2 Co-op', logo: IMG + 'efootball.png', glow: 'rgba(34,197,94,.34)', min: 2, max: 3, idLabel: 'Username / ID eFootball', idHint: '5–20 huruf/angka', idRe: /^[A-Za-z0-9_\-]{5,20}$/ }
  };
  const GAME_ORDER = ['mlbb', 'valorant', 'freefire', 'pubgm', 'efootball'];

  const RULES = {
    mlbb: ['Mode Draft Pick, server Indonesia, patch terbaru saat turnamen berlangsung.', 'Global Ban & Pick berlaku sesuai ketentuan panitia.', 'Pemain wajib check-in di lobby 15 menit sebelum jadwal.'],
    valorant: ['Format Standard 5v5 dengan Map Veto (BO1 grup, BO3 playoff).', 'Pemain wajib menggunakan akun Riot sendiri; boosting/smurf dilarang.', 'Pause taktis maksimal 2x per map, masing-masing 2 menit.'],
    freefire: ['Mode Clash Squad 4v4 dengan aturan Custom Room panitia.', 'Karakter & skill mengikuti daftar yang diizinkan panitia.', 'Pemain wajib join room maksimal 10 menit sebelum match.'],
    pubgm: ['Mode Team Deathmatch 4v4 pada map yang ditentukan panitia.', 'Senjata & perlengkapan mengikuti pengaturan Custom Room.', 'Pemain wajib join lobby 10 menit sebelum match.'],
    efootball: ['Pertandingan 2v2 co-op, durasi 10 menit per match.', 'Formasi & squad boleh dipilih bebas sesuai batas rating panitia.', 'Pemain wajib memakai akun & perangkat sendiri.']
  };
  const RULES_COMMON = ['Dilarang keras memakai cheat, hack, bug, atau third-party tools — diskualifikasi permanen.', 'Keterlambatan lebih dari 10 menit dianggap WO (walkover).', 'Sikap sportif wajib dijaga; toxic chat dapat dikenai sanksi.', 'Keputusan panitia dan wasit bersifat final.'];

  // Turnamen. Semua hari dihitung relatif dari hari ini (startDay: 0 = hari ini)
  const TOURNAMENTS = [
    { id: 'nexus-cup-mlbb', game: 'mlbb', name: 'Nexus Cup MLBB Season 1', tier: 'Utama', featured: true, startDay: 6, endDay: 9, closeDay: 4, prize: 150000000, slots: 32, filled: 24, fee: 150000, format: 'Double Elimination · BO3 · Grand Final BO5', desc: 'Turnamen Mobile Legends utama NEXUS ARENA. 32 tim terbaik Indonesia berebut gelar juara dan prize pool terbesar musim ini, dengan siaran langsung dan final di arena.' },
    { id: 'valorant-championship', game: 'valorant', name: 'Valorant Championship', tier: 'Major', featured: true, startDay: 9, endDay: 12, closeDay: 6, prize: 250000000, slots: 16, filled: 15, fee: 250000, format: 'Babak Grup + Double Elimination · BO3', desc: 'Kejuaraan Valorant tingkat nasional untuk 16 tim. Tim terbaik akan bertarung di bracket double elimination dan final BO5 di panggung utama.' },
    { id: 'freefire-battle', game: 'freefire', name: 'Free Fire Battle', tier: 'Terbuka', featured: true, startDay: 4, endDay: 6, closeDay: 3, prize: 100000000, slots: 48, filled: 38, fee: 100000, format: 'Babak Grup + Playoff · Clash Squad', desc: 'Turnamen Free Fire Clash Squad terbuka untuk semua squad. Kompetisi cepat, intens, dan penuh aksi dengan hadiah menarik bagi juara.' },
    { id: 'mlbb-rookie-series', game: 'mlbb', name: 'MLBB Rookie Series', tier: 'Pemula', startDay: -3, endDay: 2, closeDay: -5, prize: 25000000, slots: 16, filled: 16, fee: 50000, format: 'Single Elimination · BO3', desc: 'Ajang khusus tim pendatang baru untuk merasakan atmosfer turnamen profesional sebelum naik ke level Premier.' },
    { id: 'valorant-open-qualifier', game: 'valorant', name: 'Valorant Open Qualifier', tier: 'Kualifikasi', startDay: -2, endDay: 3, closeDay: -4, prize: 40000000, slots: 32, filled: 32, fee: 100000, format: 'Double Elimination · BO1/BO3', desc: 'Babak kualifikasi terbuka. Empat tim terbaik mendapat slot langsung ke Valorant Championship.' },
    { id: 'freefire-squad-showdown', game: 'freefire', name: 'Free Fire Squad Showdown', tier: 'Terbuka', startDay: 12, endDay: 14, closeDay: 10, prize: 35000000, slots: 24, filled: 24, fee: 75000, format: 'Round Robin + Final · Clash Squad', desc: 'Showdown antar-squad dengan format round robin. Seluruh slot sudah terisi — pantau jadwal untuk menonton.' },
    { id: 'pubgm-warzone-invitational', game: 'pubgm', name: 'PUBG Mobile Warzone Invitational', tier: 'Undangan', startDay: 15, endDay: 17, closeDay: 12, prize: 75000000, slots: 32, filled: 18, fee: 100000, format: 'Babak Grup + Grand Final · TDM', desc: 'Undangan terbuka untuk tim PUBG Mobile terbaik. Duel Team Deathmatch cepat dengan bracket yang adil dan transparan.' },
    { id: 'efootball-duo-league', game: 'efootball', name: 'eFootball Duo League', tier: 'Liga', startDay: 11, endDay: 13, closeDay: 9, prize: 30000000, slots: 32, filled: 21, fee: 75000, format: 'Single Elimination · 2v2 Co-op', desc: 'Liga eFootball 2v2 co-op. Ajak partner terbaikmu dan buktikan siapa duo terkuat di lapangan hijau virtual.' }
  ];

  // Tim fiktif (ganti `img` dengan path foto tim bila ingin memakai gambar sendiri)
  const TEAMS = {};
  [['nw', 'Nexus Wolves', '#FF4655', '#8B5CF6'], ['cv', 'Crimson Vipers', '#ef4444', '#7f1d1d'], ['pr', 'Phantom Rift', '#8B5CF6', '#312e81'], ['nr', 'Neon Reapers', '#00E5FF', '#2563eb'],
   ['ir', 'Iron Dragons', '#f59e0b', '#b45309'], ['sl', 'Skyline Esports', '#38bdf8', '#0369a1'], ['sh', 'Shadow Legion', '#64748b', '#0f172a'], ['at', 'Apex Titans', '#22c55e', '#166534'],
   ['qf', 'Quantum Five', '#00E5FF', '#8B5CF6'], ['rf', 'Royal Falcons', '#f59e0b', '#9a3412'], ['bs', 'Blaze Syndicate', '#FF4655', '#f59e0b'], ['cr', 'Cyber Ronin', '#a855f7', '#0ea5e9'],
   ['vh', 'Void Hunters', '#6366f1', '#0f172a'], ['ss', 'Silent Strike', '#14b8a6', '#134e4a'], ['ez', 'Eclipse Zero', '#f43f5e', '#4c0519'], ['ho', 'Hyper Orbit', '#06b6d4', '#4338ca'],
   ['gh', 'Ghost Hive', '#84cc16', '#365314'], ['ws', 'Wild Storm', '#0ea5e9', '#1e3a8a'], ['ib', 'Inferno Brigade', '#f97316', '#9a3412'], ['ta', 'Toxic Alpha', '#22c55e', '#064e3b'],
   ['sg', 'Savage Guild', '#ef4444', '#450a0a'], ['lm', 'Lunar Mob', '#c084fc', '#4c1d95'], ['dk', 'Dark Knights', '#475569', '#020617'], ['ph', 'Phoenix Rush', '#fb923c', '#be123c'],
   ['kz', 'Kilo Zero', '#eab308', '#713f12'], ['mt', 'Midnight Tactics', '#6366f1', '#1e1b4b'], ['rg', 'Red Garrison', '#dc2626', '#7f1d1d'], ['ob', 'Orbit Squad', '#22d3ee', '#0e7490'],
   ['sv', 'Savage Vanguard', '#f59e0b', '#78350f'], ['tw', 'Tidal Wave', '#3b82f6', '#1e3a8a'],
   ['pl', 'Pitch Lords', '#22c55e', '#14532d'], ['gb', 'Golden Boots FC', '#eab308', '#854d0e'], ['sk', 'Striker Kings', '#ef4444', '#991b1b'], ['ds', 'Dribble Syndicate', '#8B5CF6', '#4c1d95'],
   ['vo', 'Volt FC', '#00E5FF', '#0369a1'], ['fx', 'Fox United', '#fb923c', '#9a3412']
  ].forEach(t => { TEAMS[t[0]] = { name: t[1], c1: t[2], c2: t[3], img: '' }; });

  // Pertandingan. rel = menit relatif dari jam sekarang; day/h = hari relatif & jam WIB
  const MATCHES = [
    { id: 'm01', t: 'mlbb-rookie-series', round: 'Semifinal · Game 3', a: 'nw', b: 'cv', rel: -25, dur: 120, sa: 1, sb: 1 },
    { id: 'm02', t: 'valorant-open-qualifier', round: 'Final Upper Bracket', a: 'qf', b: 'rf', rel: -40, dur: 120, sa: 7, sb: 5 },
    { id: 'm03', t: 'mlbb-rookie-series', round: 'Semifinal', a: 'pr', b: 'nr', rel: 180, dur: 120 },
    { id: 'm04', t: 'valorant-open-qualifier', round: 'Lower Bracket Ronde 3', a: 'bs', b: 'cr', rel: 300, dur: 120 },
    { id: 'm05', t: 'freefire-battle', round: 'Grup A · Clash Squad', a: 'gh', b: 'ws', day: 4, h: 16 },
    { id: 'm06', t: 'freefire-battle', round: 'Grup B · Clash Squad', a: 'ib', b: 'ta', day: 4, h: 19 },
    { id: 'm07', t: 'freefire-battle', round: 'Grup C · Clash Squad', a: 'lm', b: 'dk', day: 5, h: 16 },
    { id: 'm08', t: 'nexus-cup-mlbb', round: 'Babak 16 Besar', a: 'ir', b: 'at', day: 6, h: 13 },
    { id: 'm09', t: 'nexus-cup-mlbb', round: 'Babak 16 Besar', a: 'sl', b: 'sh', day: 6, h: 16 },
    { id: 'm10', t: 'valorant-championship', round: 'Babak Grup · Match 1', a: 'vh', b: 'ss', day: 9, h: 18 },
    { id: 'm11', t: 'efootball-duo-league', round: 'Babak 32 Besar', a: 'pl', b: 'gb', day: 11, h: 14 },
    { id: 'm12', t: 'pubgm-warzone-invitational', round: 'Grup A · TDM', a: 'kz', b: 'mt', day: 15, h: 15 },
    { id: 'm13', t: 'mlbb-rookie-series', round: 'Perempat Final', a: 'ir', b: 'sl', day: -1, h: 19, dur: 120, sa: 2, sb: 0 },
    { id: 'm14', t: 'mlbb-rookie-series', round: 'Perempat Final', a: 'sh', b: 'at', day: -1, h: 16, dur: 120, sa: 2, sb: 1 },
    { id: 'm15', t: 'valorant-open-qualifier', round: 'Upper Bracket Ronde 1', a: 'ez', b: 'vh', day: -1, h: 18, dur: 120, sa: 13, sb: 9 },
    { id: 'm16', t: 'valorant-open-qualifier', round: 'Upper Bracket Ronde 1', a: 'ss', b: 'ho', day: -1, h: 15, dur: 120, sa: 11, sb: 13 },
    { id: 'm17', t: 'mlbb-rookie-series', round: 'Babak Grup', a: 'nw', b: 'pr', day: -2, h: 19, dur: 120, sa: 2, sb: 1 }
  ];

  // Event tiket (harga & stok per jenis: Regular, VIP, VVIP)
  const TICKET_TYPES = [
    { key: 'regular', name: 'Regular', cls: 'tier-regular', perks: ['Akses area tribun umum', 'Merchandise stiker eksklusif', 'E-ticket digital'] },
    { key: 'vip', name: 'VIP', cls: 'tier-vip', perks: ['Tribun premium dekat panggung', 'Merchandise lanyard + poster', 'Akses fast-track masuk'] },
    { key: 'vvip', name: 'VVIP', cls: 'tier-vvip', perks: ['Kursi terdepan + lounge', 'Meet & greet pemain', 'Merchandise kit lengkap'] }
  ];
  const EVENTS = [
    { id: 'ev-mlbb-final', t: 'nexus-cup-mlbb', name: 'Nexus Cup MLBB — Grand Final', venue: 'Nexus Arena Hall, Jakarta', day: 9, h: 15, price: [75000, 200000, 450000], stock: [300, 80, 20] },
    { id: 'ev-valo-final', t: 'valorant-championship', name: 'Valorant Championship — Grand Final', venue: 'Nexus Arena Hall, Jakarta', day: 12, h: 16, price: [100000, 250000, 500000], stock: [250, 60, 15] },
    { id: 'ev-ff-final', t: 'freefire-battle', name: 'Free Fire Battle — Finals', venue: 'Nexus Arena Hall, Jakarta', day: 6, h: 17, price: [60000, 150000, 350000], stock: [200, 40, 0] },
    { id: 'ev-pubgm-final', t: 'pubgm-warzone-invitational', name: 'PUBG Mobile Warzone — Grand Final', venue: 'Nexus Arena Hall, Jakarta', day: 17, h: 15, price: [70000, 180000, 400000], stock: [250, 50, 12] }
  ];

  const STATUS = {
    open: ['Dibuka', 'badge-open'], closing: ['Segera Ditutup', 'badge-closing'],
    full: ['Penuh', 'badge-full'], ongoing: ['Berlangsung', 'badge-ongoing']
  };
  const MSTATUS = { upcoming: ['Akan Datang', 'badge-upcoming'], live: ['Live', 'badge-live'], finished: ['Selesai', 'badge-finished'] };

  /* =================================================================
     2. HELPER
     ================================================================= */
  const $one = (s, r = document) => r.querySelector(s);
  const $all = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const param = k => new URLSearchParams(location.search).get(k);
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const rupiah = n => 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(n));
  const rupiahShort = n => n >= 1e6 ? 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' Jt' : rupiah(n);
  const randCode = (prefix) => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return prefix + '-' + s; };
  const initials = name => name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 3).map(w => w[0]).join('').toUpperCase();

  // Format tanggal & jam selalu dalam WIB agar konsisten di semua perangkat
  const fmt = o => new Intl.DateTimeFormat('id-ID', Object.assign({ timeZone: TZ }, o));
  const F_DATE = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
  const F_LONG = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const F_TIME = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const F_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const fmtDate = ts => F_DATE.format(ts);
  const fmtTime = ts => F_TIME.format(ts).replace('.', ':');
  const fmtDateTime = ts => fmtDate(ts) + ', ' + fmtTime(ts) + ' WIB';
  const dayKey = ts => F_KEY.format(ts);
  function dayAt(offset, h = 19, m = 0) { const [y, mo, d] = dayKey(NOW).split('-').map(Number); return Date.UTC(y, mo - 1, d + offset, h - 7, m); }
  function dayLabel(ts) {
    const k = dayKey(ts);
    if (k === dayKey(Date.now())) return 'Hari ini';
    if (k === dayKey(Date.now() + 864e5)) return 'Besok';
    if (k === dayKey(Date.now() - 864e5)) return 'Kemarin';
    return '';
  }

  // Wrapper LocalStorage (aman bila storage diblokir browser)
  const KEYS = { users: 'nx_users', session: 'nx_session', regs: 'nx_registrations', tickets: 'nx_tickets', news: 'nx_newsletter' };
  const Store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
  };

  // Turunan data turnamen
  const tById = id => TOURNAMENTS.find(t => t.id === id);
  const evById = id => EVENTS.find(e => e.id === id);
  const tStart = t => dayAt(t.startDay, 16);
  const tEnd = t => dayAt(t.endDay, 21);
  const tClose = t => dayAt(t.closeDay, 23, 59);
  const localRegs = () => Store.get(KEYS.regs, []);
  const filledSlots = t => Math.min(t.slots, t.filled + localRegs().filter(r => r.tournamentId === t.id).length);
  function tStatus(t) {
    if (t.startDay <= 0) return 'ongoing';
    if (filledSlots(t) >= t.slots) return 'full';
    if (t.slots - filledSlots(t) <= 4 || t.closeDay <= 2) return 'closing';
    return 'open';
  }
  const canRegister = t => ['open', 'closing'].includes(tStatus(t));
  const mStart = m => m.rel !== undefined ? HOUR_BASE + m.rel * 6e4 : dayAt(m.day, m.h);
  function mStatus(m) {
    const s = mStart(m), e = s + (m.dur || 120) * 6e4, n = Date.now();
    return n < s ? 'upcoming' : n < e ? 'live' : 'finished';
  }
  function buildSchedule(t) {
    const mid = Math.floor((t.startDay + t.endDay) / 2);
    const list = [
      { at: dayAt(t.closeDay, 23, 59), title: 'Pendaftaran ditutup', desc: 'Batas akhir pendaftaran dan verifikasi data tim.' },
      { at: dayAt(t.startDay - 1, 19), title: 'Technical Meeting', desc: 'Briefing peraturan, pembagian bagan, dan pengecekan lobby.' },
      { at: dayAt(t.startDay, 13), title: 'Babak Penyisihan', desc: 'Pertandingan grup / round pertama dimulai.' }
    ];
    if (mid > t.startDay && mid < t.endDay) list.push({ at: dayAt(mid, 15), title: 'Playoff', desc: 'Perebutan tiket menuju Grand Final.' });
    list.push({ at: dayAt(t.endDay, 16), title: 'Grand Final & Penyerahan Hadiah', desc: 'Final, seremoni penutupan, dan pembagian hadiah.' });
    return list;
  }
  function buildPrizes(total) {
    return [[1, 'Juara 1', .5], [2, 'Juara 2', .25], [3, 'Juara 3', .15], [4, 'Juara 4', .1]].map(p => ({ place: p[0], label: p[1], amt: total * p[2] }));
  }
  function buildReqs(t) {
    const g = GAMES[t.game];
    return ['Tim terdiri dari ' + g.min + ' pemain utama dan maksimal ' + (g.max - g.min) + ' pemain cadangan.', 'Seluruh pemain berusia minimal 15 tahun (pelajar, mahasiswa, atau umum).', 'Memiliki akun ' + g.name + ' aktif dengan ' + g.idLabel + ' yang valid.', 'Kapten bersedia dihubungi melalui WhatsApp dan email.', 'Satu pemain hanya boleh terdaftar pada satu tim di turnamen yang sama.', 'Biaya pendaftaran ' + rupiah(t.fee) + ' per tim (simulasi).'];
  }

  /* =================================================================
     3. AUTH SIMULASI (front-end only, BUKAN autentikasi sungguhan)
     ================================================================= */
  const Auth = {
    hash: s => btoa(unescape(encodeURIComponent('nx::' + s))),
    users() { return Store.get(KEYS.users, []); },
    seed() {
      if (Store.get(KEYS.users, null) === null) {
        Store.set(KEYS.users, [{ id: 'u-demo', name: 'Demo Player', email: 'demo@nexusarena.id', pass: Auth.hash('demo1234'), createdAt: Date.now() }]);
      }
    },
    current() {
      const s = Store.get(KEYS.session, null);
      return s ? (Auth.users().find(u => u.id === s.id) || null) : null;
    },
    login(email, pass) {
      const u = Auth.users().find(x => x.email === email.trim().toLowerCase());
      if (!u) return { ok: false, field: 'email', msg: 'Email belum terdaftar.' };
      if (u.pass !== Auth.hash(pass)) return { ok: false, field: 'password', msg: 'Password salah.' };
      Store.set(KEYS.session, { id: u.id, at: Date.now() });
      return { ok: true, user: u };
    },
    register(name, email, pass) {
      const users = Auth.users();
      if (users.some(u => u.email === email.trim().toLowerCase())) return { ok: false, field: 'email', msg: 'Email sudah terdaftar.' };
      const u = { id: 'u-' + Date.now().toString(36), name: name.trim(), email: email.trim().toLowerCase(), pass: Auth.hash(pass), createdAt: Date.now() };
      users.push(u);
      if (!Store.set(KEYS.users, users)) return { ok: false, field: 'email', msg: 'Penyimpanan browser tidak tersedia.' };
      Store.set(KEYS.session, { id: u.id, at: Date.now() });
      return { ok: true, user: u };
    },
    logout() { Store.del(KEYS.session); }
  };

  const RE = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    phone: /^(?:\+62|62|0)8\d{8,11}$/,
    person: /^[\p{L}][\p{L}\s.'\-]{2,39}$/u
  };
  const cleanPhone = s => String(s).replace(/[\s\-()]/g, '');

  // Tampilkan / hapus pesan error pada sebuah input
  function setErr(input, msg) {
    if (!input) return;
    const box = input.closest('.field') || input.parentElement;
    const fb = box.querySelector('.invalid-feedback');
    input.classList.toggle('is-invalid', !!msg);
    input.classList.toggle('is-valid', !msg && input.value.trim() !== '');
    if (fb) { fb.textContent = msg || ''; fb.style.display = msg ? 'block' : 'none'; }
  }

  /* =================================================================
     4. UI GLOBAL
     ================================================================= */
  const Toast = {
    show(type, title, msg, ms) {
      let stack = $one('.toast-stack');
      if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; document.body.appendChild(stack); }
      const icons = { success: 'bi-check-circle-fill', error: 'bi-x-octagon-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
      const el = document.createElement('div');
      el.className = 'nx-toast ' + type;
      el.setAttribute('role', type === 'error' ? 'alert' : 'status');
      el.innerHTML = '<i class="bi ' + (icons[type] || icons.info) + ' t-ico"></i><div><strong>' + esc(title) + '</strong>' + (msg ? '<p>' + esc(msg) + '</p>' : '') + '</div><button type="button" class="t-close" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>';
      stack.appendChild(el);
      const close = () => { el.classList.add('hide'); setTimeout(() => el.remove(), 350); };
      el.querySelector('.t-close').addEventListener('click', close);
      setTimeout(close, ms || 4500);
    }
  };

  // Satu ticker global untuk semua countdown di halaman
  const Countdown = {
    items: [], timer: null,
    html(small) {
      const box = (u, l) => '<div class="cd-box"><span class="cd-num" data-u="' + u + '">00</span><span class="cd-lbl">' + l + '</span></div>';
      return '<div class="countdown' + (small ? ' sm' : '') + '" role="timer">' + box('d', 'Hari') + box('h', 'Jam') + box('m', 'Menit') + box('s', 'Detik') + '</div>';
    },
    bind(el, target) {
      if (!el) return;
      this.items.push({ el, target });
      this.tick();
      if (!this.timer) this.timer = setInterval(() => this.tick(), 1000);
    },
    tick() {
      const now = Date.now();
      this.items = this.items.filter(i => i.el.isConnected);
      this.items.forEach(i => {
        const d = Math.max(0, i.target - now);
        const v = { d: Math.floor(d / 864e5), h: Math.floor(d % 864e5 / 36e5), m: Math.floor(d % 36e5 / 6e4), s: Math.floor(d % 6e4 / 1e3) };
        Object.keys(v).forEach(u => { const n = i.el.querySelector('[data-u="' + u + '"]'); if (n) n.textContent = String(v[u]).padStart(2, '0'); });
      });
    }
  };

  function initReveal(root) {
    const els = $all('.reveal:not(.visible)', root || document);
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('visible')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
    }), { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    els.forEach((e, i) => { e.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(e); });
  }

  const NAV = [['index.html', 'Beranda', 'home'], ['tournament.html', 'Turnamen', 'tournament'], ['schedule.html', 'Jadwal', 'schedule'], ['participants.html', 'Peserta', 'participants'], ['tickets.html', 'Tiket', 'tickets'], ['registration.html', 'Daftar', 'registration']];

  function renderNavbar() {
    const root = $one('#nav-root');
    if (!root) return;
    const page = document.body.dataset.page;
    const user = Auth.current();
    const links = NAV.map(n => '<li><a href="' + n[0] + '" class="' + (n[2] === page ? 'active' : '') + '"' + (n[2] === page ? ' aria-current="page"' : '') + '>' + n[1] + '</a></li>').join('');
    const actions = user
      ? '<div class="nx-user" id="nxUser"><button type="button" class="nx-user-btn" id="nxUserBtn" aria-haspopup="true" aria-expanded="false"><span class="nx-avatar">' + esc(initials(user.name) || 'U').slice(0, 2) + '</span>' + esc(user.name.split(' ')[0]) + ' <i class="bi bi-chevron-down small"></i></button>' +
        '<div class="nx-user-menu"><div class="who"><strong>' + esc(user.name) + '</strong><small>' + esc(user.email) + '</small></div>' +
        '<a href="registration.html#my"><i class="bi bi-people"></i> Pendaftaran Saya</a><a href="tickets.html#my"><i class="bi bi-ticket-perforated"></i> Tiket Saya</a>' +
        '<button type="button" class="logout" id="nxLogout"><i class="bi bi-box-arrow-right"></i> Keluar</button></div></div>'
      : '<a href="login.html" class="btn-nx btn-sm"><i class="bi bi-person"></i> Masuk</a>';
    root.innerHTML = '<header class="nx-nav" id="nxNav"><div class="container-xl">' +
      '<a class="nx-brand" href="index.html" aria-label="NEXUS ARENA — Home"><img src="assets/images/logo-nexus.png" alt="Logo NEXUS ARENA"><span>NEXUS <b>ARENA</b></span></a>' +
      '<button type="button" class="nx-burger" id="nxBurger" aria-label="Buka menu" aria-expanded="false" aria-controls="nxCollapse"><span></span><span></span><span></span></button>' +
      '<nav class="nx-collapse" id="nxCollapse" aria-label="Navigasi utama"><ul class="nx-menu">' + links + '</ul><div class="nx-actions">' + actions + '</div></nav>' +
      '</div><div class="nav-overlay" id="navOverlay"></div></header>';

    const burger = $one('#nxBurger'), panel = $one('#nxCollapse'), overlay = $one('#navOverlay');
    const setMenu = open => {
      panel.classList.toggle('open', open); burger.classList.toggle('active', open); overlay.classList.toggle('show', open);
      burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => setMenu(!panel.classList.contains('open')));
    overlay.addEventListener('click', () => setMenu(false));
    $all('.nx-menu a', panel).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); $one('#nxUser') && $one('#nxUser').classList.remove('open'); } });
    window.addEventListener('resize', () => { if (window.innerWidth > 991) setMenu(false); });

    const ubtn = $one('#nxUserBtn');
    if (ubtn) {
      ubtn.addEventListener('click', e => { e.stopPropagation(); const u = $one('#nxUser'); u.classList.toggle('open'); ubtn.setAttribute('aria-expanded', u.classList.contains('open')); });
      document.addEventListener('click', e => { const u = $one('#nxUser'); if (u && !u.contains(e.target)) u.classList.remove('open'); });
      $one('#nxLogout').addEventListener('click', () => { Auth.logout(); renderNavbar(); Toast.show('info', 'Anda telah keluar', 'Sampai jumpa di arena!'); document.dispatchEvent(new Event('nx-auth')); });
    }
    $(window).off('scroll.nav').on('scroll.nav', () => $('#nxNav').toggleClass('scrolled', window.scrollY > 20)).trigger('scroll.nav');
  }

  function renderFooter() {
    const root = $one('#footer-root');
    if (!root) return;
    const nav = NAV.map(n => '<li><a href="' + n[0] + '">' + n[1] + '</a></li>').join('');
    const games = GAME_ORDER.map(k => '<li><a href="tournament.html?game=' + k + '">' + GAMES[k].name + '</a></li>').join('');
    const soc = [
      ['instagram', 'Instagram: habib_0145', 'https://www.instagram.com/habib_0145/'],
      ['whatsapp', 'WhatsApp: 085735021998', 'https://wa.me/6285735021998'],
      ['tiktok', 'TikTok: abdiiii_14', 'https://www.tiktok.com/@abdiiii_14'],
      ['youtube', 'YouTube: MuhammadAbdiHabibillah', 'https://www.youtube.com/@MuhammadAbdiHabibillah']
    ].map(x => '<a href="' + x[2] + '" target="_blank" rel="noopener noreferrer" aria-label="' + x[1] + '" title="' + x[1] + '"><i class="bi bi-' + x[0] + '"></i></a>').join('') +
      // Discord tidak punya URL profil publik, jadi klik = salin username
      '<a href="#" id="discordCopy" aria-label="Discord: habib053261 (klik untuk menyalin)" title="Discord: habib053261 (klik untuk menyalin)"><i class="bi bi-discord"></i></a>';
    root.innerHTML = '<footer class="nx-footer"><div class="container-xl"><div class="row g-5">' +
      '<div class="col-lg-4"><a class="nx-brand mb-3" href="index.html"><img src="assets/images/logo-nexus.png" alt="Logo NEXUS ARENA"><span>NEXUS <b>ARENA</b></span></a>' +
      '<p>Bertanding. Taklukkan. Jadilah Legenda.<br>Platform pengelolaan turnamen e-sport: pendaftaran tim, jadwal pertandingan, data peserta, dan tiket dalam satu tempat.</p><div class="socials">' + soc + '</div><p class="small mt-3 mb-0"><i class="bi bi-whatsapp text-cyan"></i> Kontak: 0857-3502-1998</p></div>' +
      '<div class="col-6 col-lg-2"><h5>Navigasi</h5><ul>' + nav + '</ul></div>' +
      '<div class="col-6 col-lg-2"><h5>Game</h5><ul>' + games + '</ul></div>' +
      '<div class="col-lg-4"><h5>Info Terbaru</h5><p>Dapatkan info turnamen & slot pendaftaran terbaru.</p>' +
      '<form class="newsletter field" id="newsForm" novalidate><div class="flex-grow-1"><input type="email" class="form-control" id="newsEmail" placeholder="email@kamu.com" aria-label="Email untuk info terbaru"><div class="invalid-feedback"></div></div><button class="btn-nx btn-sm" type="submit">Gabung</button></form></div>' +
      '</div><div class="footer-bottom"><span>© <span id="yr">' + new Date().getFullYear() + '</span> NEXUS ARENA. Seluruh hak dilindungi. Logo game adalah milik masing-masing pemegang merek.</span>' +
      '<button type="button" class="btn-nx btn-nx-ghost btn-sm" id="resetDemo"><i class="bi bi-arrow-counterclockwise"></i> Reset Data Demo</button></div></div></footer>';

    $one('#discordCopy').addEventListener('click', e => {
      e.preventDefault();
      const done = () => Toast.show('success', 'Username Discord disalin', 'habib053261 — tempel di Discord untuk menambahkan teman.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('habib053261').then(done, () => Toast.show('info', 'Username Discord', 'habib053261'));
      else Toast.show('info', 'Username Discord', 'habib053261');
    });
    $one('#newsForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $one('#newsEmail'), v = inp.value.trim().toLowerCase();
      if (!RE.email.test(v)) { setErr(inp, 'Masukkan email yang valid.'); return; }
      const list = Store.get(KEYS.news, []);
      if (list.includes(v)) { setErr(inp, 'Email ini sudah berlangganan.'); return; }
      list.push(v); Store.set(KEYS.news, list); setErr(inp, ''); inp.value = ''; inp.classList.remove('is-valid');
      Toast.show('success', 'Berhasil berlangganan', 'Info turnamen akan dikirim ke ' + v);
    });
    $one('#resetDemo').addEventListener('click', () => {
      if (!confirm('Hapus seluruh data demo (akun, pendaftaran, tiket) di browser ini?')) return;
      Object.values(KEYS).forEach(Store.del);
      Toast.show('success', 'Data demo direset', 'Halaman akan dimuat ulang.');
      setTimeout(() => location.reload(), 900);
    });
  }

  // Efek jQuery global: tombol back-to-top, smooth scroll anchor
  function initGlobalFx() {
    const $top = $('<button type="button" class="back-top" aria-label="Kembali ke atas"><i class="bi bi-arrow-up"></i></button>').appendTo('body');
    $(window).on('scroll.top', () => $top.toggleClass('show', window.scrollY > 500));
    $top.on('click', () => $('html, body').animate({ scrollTop: 0 }, 500));
    $(document).on('click', 'a[href^="#"]:not([href="#"])', function (e) {
      const $t = $(this.hash);
      if ($t.length) { e.preventDefault(); $('html, body').animate({ scrollTop: $t.offset().top - 90 }, 500); }
    });
  }

  /* =================================================================
     5. KOMPONEN
     ================================================================= */
  const gameLogo = (id, size) => '<span class="logo-plate ' + (size || 'sm') + '"><img src="' + GAMES[id].logo + '" alt="Logo ' + esc(GAMES[id].name) + '" loading="lazy"></span>';
  const teamLogo = (id, cls) => {
    const t = TEAMS[id];
    return '<span class="team-logo ' + (cls || '') + '" style="--c1:' + t.c1 + ';--c2:' + t.c2 + '" aria-hidden="true">' + (t.img ? '<img src="' + esc(t.img) + '" alt="">' : esc(initials(t.name))) + '</span>';
  };
  const tBadge = st => '<span class="badge-nx ' + STATUS[st][1] + '">' + STATUS[st][0] + '</span>';
  const mBadge = st => '<span class="badge-nx ' + MSTATUS[st][1] + '">' + MSTATUS[st][0] + '</span>';
  const dateRange = t => fmtDate(tStart(t)) + ' – ' + fmtDate(tEnd(t));

  function tournamentCard(t, opt) {
    opt = opt || {};
    const g = GAMES[t.game], st = tStatus(t), filled = filledSlots(t), pct = Math.round(filled / t.slots * 100);
    const detail = opt.link
      ? '<a class="btn-nx btn-nx-outline btn-sm" href="tournament.html?detail=' + t.id + '">Lihat Detail</a>'
      : '<button type="button" class="btn-nx btn-nx-outline btn-sm" data-detail="' + t.id + '">Detail Turnamen</button>';
    const reg = canRegister(t)
      ? '<a class="btn-nx btn-sm" href="registration.html?t=' + t.id + '">Daftar</a>'
      : '<button type="button" class="btn-nx btn-sm" disabled title="Pendaftaran tidak tersedia">' + (st === 'full' ? 'Slot Penuh' : 'Berlangsung') + '</button>';
    return '<article class="nx-card hoverable t-card"><div class="t-cover" style="--gc:' + g.glow + '">' + tBadge(st) + '<span class="badge-nx badge-game t-tier">' + esc(t.tier) + '</span>' +
      '<span class="logo-plate"><img src="' + g.logo + '" alt="Logo ' + esc(g.name) + '" loading="lazy"></span></div>' +
      '<div class="t-body"><span class="t-game">' + esc(g.name) + ' · ' + esc(g.mode) + '</span><h3 class="t-title">' + esc(t.name) + '</h3>' +
      '<div class="t-meta"><div><small>Tanggal</small><strong>' + fmtDate(tStart(t)) + '</strong></div><div><small>Total Hadiah</small><strong class="prize">' + rupiahShort(t.prize) + '</strong></div>' +
      '<div><small>Slot Tim</small><strong>' + filled + ' / ' + t.slots + '</strong></div><div><small>Biaya</small><strong>' + rupiah(t.fee) + '</strong></div></div>' +
      '<div class="slot-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Slot terisi"><span style="width:' + pct + '%"></span></div>' +
      '<small class="text-muted-nx mb-3">' + pct + '% slot terisi</small><div class="t-foot mt-3">' + detail + reg + '</div></div></article>';
  }

  function matchCard(m) {
    const t = tById(m.t), st = mStatus(m), s = mStart(m), A = TEAMS[m.a], B = TEAMS[m.b];
    const mid = st === 'upcoming' ? 'VS' : '<span class="score">' + m.sa + ' : ' + m.sb + '</span>';
    return '<article class="nx-card match-card hoverable"><div class="match-top"><div class="d-flex align-items-center gap-2">' + gameLogo(t.game, 'xs') + '<span class="t-name">' + esc(t.name) + '</span></div>' + mBadge(st) + '</div>' +
      '<div class="versus"><div class="team">' + teamLogo(m.a) + '<span class="team-name">' + esc(A.name) + '</span></div><div class="vs">' + mid + '</div><div class="team">' + teamLogo(m.b) + '<span class="team-name">' + esc(B.name) + '</span></div></div>' +
      '<div class="match-bottom"><span><i class="bi bi-calendar-event"></i>' + fmtDate(s) + '</span><span><i class="bi bi-clock"></i>' + fmtTime(s) + ' WIB</span></div></article>';
  }

  // Modal helper (Bootstrap)
  const modal = id => window.bootstrap.Modal.getOrCreateInstance($one(id));

  // Cetak: salin isi bukti ke area khusus agar hasil cetak bersih
  function printHtml(html) {
    let a = $one('#printArea');
    if (!a) { a = document.createElement('div'); a.id = 'printArea'; document.body.appendChild(a); }
    a.innerHTML = html;
    window.print();
  }

  /* =================================================================
     6A. HOME
     ================================================================= */
  function initHome() {
    // Countdown turnamen terdekat
    const next = TOURNAMENTS.filter(t => tStart(t) > Date.now()).sort((a, b) => tStart(a) - tStart(b))[0];
    if (next) {
      $one('#heroTName').textContent = next.name;
      $one('#heroTLogo').innerHTML = gameLogo(next.game, 'sm');
      $one('#heroTDate').textContent = fmtDateTime(tStart(next));
      $one('#heroTLink').href = 'registration.html?t=' + next.id;
      $one('#heroCountdown').innerHTML = Countdown.html();
      Countdown.bind($one('#heroCountdown .countdown'), tStart(next));
    }
    // Logo game
    $one('#gameStrip').innerHTML = GAME_ORDER.map(k => '<div class="col-6 col-md-4 col-lg reveal"><a class="nx-card hoverable d-flex flex-column align-items-center gap-2 p-3 h-100 text-center" href="tournament.html?game=' + k + '">' + gameLogo(k, 'md') + '<span class="font-head small text-white">' + GAMES[k].name + '</span><small class="text-muted-nx">' + GAMES[k].mode + '</small></a></div>').join('');
    // Featured
    $one('#featuredGrid').innerHTML = ['nexus-cup-mlbb', 'valorant-championship', 'freefire-battle'].map(id => '<div class="col-md-6 col-xl-4 reveal">' + tournamentCard(tById(id), { link: true }) + '</div>').join('');
    // Statistik
    const teams = TOURNAMENTS.reduce((s, t) => s + filledSlots(t), 0);
    const players = TOURNAMENTS.reduce((s, t) => s + t.filled * GAMES[t.game].min, 0) + localRegs().reduce((s, r) => s + r.members.length, 0);
    const prize = TOURNAMENTS.reduce((s, t) => s + t.prize, 0);
    [['#stT', TOURNAMENTS.length], ['#stTeams', teams], ['#stPlayers', players], ['#stPrize', Math.round(prize / 1e6)]].forEach(p => { $one(p[0]).dataset.count = p[1]; });
    // Pertandingan terdekat (live dulu, lalu upcoming)
    const list = MATCHES.filter(m => mStatus(m) !== 'finished').sort((a, b) => mStart(a) - mStart(b)).slice(0, 6);
    $one('#homeMatches').innerHTML = list.map(m => '<div class="col-md-6 col-lg-4 reveal">' + matchCard(m) + '</div>').join('');

    // Hitung angka naik (jQuery animate) saat section terlihat
    const run = () => $('.counter').each(function () {
      const $el = $(this), end = +$el.data('count'), f = v => Math.round(v).toLocaleString('id-ID');
      $({ v: 0 }).animate({ v: end }, { duration: 1600, step: v => $el.text(f(v)), complete: () => $el.text(f(end)) });
    });
    const row = $one('#statsRow');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { run(); io.disconnect(); } }, { threshold: .3 });
      io.observe(row);
    } else run();
  }

  /* =================================================================
     6B. TOURNAMENT
     ================================================================= */
  function initTournament() {
    const state = { game: GAME_ORDER.includes(param('game')) ? param('game') : 'all', q: param('q') || '', sort: 'date' };
    const grid = $one('#tGrid'), chips = $one('#gameChips'), info = $one('#resultInfo'), empty = $one('#emptyState'), search = $one('#searchInput'), sortSel = $one('#sortSelect');
    search.value = state.q;

    function renderChips() {
      const all = [['all', 'Semua Game', TOURNAMENTS.length]].concat(GAME_ORDER.map(k => [k, GAMES[k].name, TOURNAMENTS.filter(t => t.game === k).length]));
      chips.innerHTML = all.map(c => '<button type="button" class="chip' + (state.game === c[0] ? ' active' : '') + '" data-game="' + c[0] + '" aria-pressed="' + (state.game === c[0]) + '">' + (c[0] !== 'all' ? '<img src="' + GAMES[c[0]].logo + '" alt="" width="20" height="14" style="object-fit:contain;background:#f3f4f6;border-radius:3px;padding:1px">' : '<i class="bi bi-grid"></i>') + c[1] + '<span class="count">' + c[2] + '</span></button>').join('');
    }
    function render() {
      const q = norm(state.q);
      let list = TOURNAMENTS.filter(t => (state.game === 'all' || t.game === state.game) && (!q || norm(t.name + ' ' + GAMES[t.game].name + ' ' + t.tier).includes(q)));
      list.sort((a, b) => state.sort === 'prize' ? b.prize - a.prize : state.sort === 'slots' ? (b.slots - filledSlots(b)) - (a.slots - filledSlots(a)) : tStart(a) - tStart(b));
      grid.innerHTML = list.map(t => '<div class="col-md-6 col-xl-4">' + tournamentCard(t) + '</div>').join('');
      info.textContent = 'Menampilkan ' + list.length + ' dari ' + TOURNAMENTS.length + ' turnamen';
      empty.classList.toggle('d-none', list.length > 0);
    }
    renderChips(); render();

    chips.addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (!b) return; state.game = b.dataset.game; renderChips(); render(); });
    search.addEventListener('input', () => { state.q = search.value; render(); });
    sortSel.addEventListener('change', () => { state.sort = sortSel.value; render(); });
    $one('#clearFilter').addEventListener('click', () => { state.game = 'all'; state.q = ''; search.value = ''; renderChips(); render(); });
    grid.addEventListener('click', e => { const b = e.target.closest('[data-detail]'); if (b) openDetail(b.dataset.detail); });
    document.addEventListener('nx-regs-changed', render);

    // Modal detail turnamen
    function openDetail(id) {
      const t = tById(id); if (!t) return;
      const g = GAMES[t.game], st = tStatus(t), filled = filledSlots(t), pct = Math.round(filled / t.slots * 100);
      const ev = EVENTS.find(e => e.t === t.id);
      const tabs = [['desc', 'Deskripsi'], ['rules', 'Peraturan'], ['reqs', 'Syarat'], ['sched', 'Jadwal'], ['prize', 'Hadiah']];
      const li = a => '<ul class="list-check">' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      const panes = {
        desc: '<p class="mb-3">' + esc(t.desc) + '</p><div class="kv"><span>Game</span><strong>' + esc(g.name) + '</strong></div><div class="kv"><span>Mode</span><strong>' + esc(g.mode) + '</strong></div><div class="kv"><span>Format</span><strong>' + esc(t.format) + '</strong></div><div class="kv"><span>Pendaftaran ditutup</span><strong>' + fmtDateTime(tClose(t)) + '</strong></div>',
        rules: li(RULES[t.game].concat(RULES_COMMON)),
        reqs: li(buildReqs(t)),
        sched: '<ul class="timeline">' + buildSchedule(t).map(s => '<li><strong>' + esc(s.title) + '</strong><span>' + fmtDateTime(s.at) + ' — ' + esc(s.desc) + '</span></li>').join('') + '</ul>',
        prize: buildPrizes(t.prize).map(p => '<div class="prize-row"><span class="place ' + (p.place < 4 ? 'place-' + p.place : 'place-x') + '">' + p.place + '</span><strong class="font-head">' + p.label + '</strong><span class="amt">' + rupiah(p.amt) + '</span></div>').join('') + '<p class="text-muted-nx small mt-2 mb-0">Total hadiah ' + rupiah(t.prize) + '. Hadiah ditransfer maksimal 14 hari setelah turnamen selesai.</p>'
      };
      $one('#detailBody').innerHTML =
        '<div class="detail-hero" style="--gc:' + g.glow + '">' + gameLogo(t.game, 'md') + '<div><div class="d-flex flex-wrap gap-2">' + tBadge(st) + '<span class="badge-nx badge-game">' + esc(t.tier) + '</span></div><h3>' + esc(t.name) + '</h3><span class="text-muted-nx">' + esc(g.name) + ' · ' + esc(t.format) + '</span></div></div>' +
        '<div class="p-3 p-md-4"><div class="info-grid mb-3"><div class="info-tile"><small>Tanggal</small><strong>' + dateRange(t) + '</strong></div><div class="info-tile"><small>Total Hadiah</small><strong class="prize">' + rupiah(t.prize) + '</strong></div><div class="info-tile"><small>Peserta</small><strong>' + filled + ' / ' + t.slots + ' tim</strong></div><div class="info-tile"><small>Biaya</small><strong>' + rupiah(t.fee) + '</strong></div></div>' +
        '<div class="slot-bar mb-3"><span style="width:' + pct + '%"></span></div>' +
        (tStart(t) > Date.now() ? '<div class="mb-4"><div class="label text-muted-nx small mb-2 text-uppercase">Dimulai dalam</div><div id="detailCd">' + Countdown.html(true) + '</div></div>' : '') +
        '<div class="nx-tabs" role="tablist">' + tabs.map((x, i) => '<button type="button" role="tab" class="nx-tab' + (i === 0 ? ' active' : '') + '" data-tab="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
        tabs.map((x, i) => '<div class="tab-pane-nx' + (i === 0 ? ' active' : '') + '" data-pane="' + x[0] + '">' + panes[x[0]] + '</div>').join('') + '</div>';
      const cd = $one('#detailCd .countdown'); if (cd) Countdown.bind(cd, tStart(t));
      $one('#detailRegister').outerHTML = canRegister(t)
        ? '<a class="btn-nx btn-sm" id="detailRegister" href="registration.html?t=' + t.id + '"><i class="bi bi-pencil-square"></i> Daftar Sekarang</a>'
        : '<button type="button" class="btn-nx btn-sm" id="detailRegister" disabled>' + (st === 'full' ? 'Slot Penuh' : 'Pendaftaran Ditutup') + '</button>';
      $one('#detailTicket').innerHTML = ev ? '<a class="btn-nx btn-nx-cyan btn-sm" href="tickets.html?event=' + ev.id + '"><i class="bi bi-ticket-perforated"></i> Beli Tiket</a>' : '';
      modal('#detailModal').show();
    }
    $one('#detailBody').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]'); if (!b) return;
      $all('.nx-tab', $one('#detailBody')).forEach(x => x.classList.toggle('active', x === b));
      $all('.tab-pane-nx', $one('#detailBody')).forEach(p => p.classList.toggle('active', p.dataset.pane === b.dataset.tab));
    });
    if (param('detail')) openDetail(param('detail'));
  }

  /* =================================================================
     6C. SCHEDULE
     ================================================================= */
  function initSchedule() {
    const state = { status: 'all', game: 'all', q: '' };
    const wrap = $one('#schedList'), chips = $one('#statusChips');

    function row(m) {
      const t = tById(m.t), st = mStatus(m), s = mStart(m);
      const mid = st === 'upcoming' ? '<span class="mid vs-only">VS</span>' : '<span class="mid">' + m.sa + ' : ' + m.sb + '</span>';
      const win = st === 'finished' ? (m.sa > m.sb ? 'a' : 'b') : '';
      return '<article class="nx-card sched-row' + (st === 'live' ? ' is-live' : '') + '">' +
        '<div class="sched-time"><strong>' + fmtTime(s) + '</strong><small>WIB · ' + fmtDate(s) + '</small></div>' +
        '<div class="sched-tour">' + gameLogo(t.game, 'sm') + '<div><strong>' + esc(t.name) + '</strong><small>' + esc(GAMES[t.game].name) + '</small></div></div>' +
        '<div class="sched-teams"><div class="side">' + teamLogo(m.a, 'sm') + '<span class="' + (win === 'a' ? 'winner' : '') + '">' + esc(TEAMS[m.a].name) + '</span></div>' + mid +
        '<div class="side right">' + teamLogo(m.b, 'sm') + '<span class="' + (win === 'b' ? 'winner' : '') + '">' + esc(TEAMS[m.b].name) + '</span></div></div>' +
        '<div class="round-tag"><strong>' + esc(m.round.split(' · ')[0]) + '</strong>' + esc(m.round.split(' · ')[1] || 'Babak pertandingan') + '</div>' +
        '<div class="sched-status">' + mBadge(st) + '</div></article>';
    }
    function groups(list, title) {
      const map = {};
      list.forEach(m => { const k = dayKey(mStart(m)); (map[k] = map[k] || []).push(m); });
      return Object.keys(map).map(k => {
        const first = map[k][0], lbl = dayLabel(mStart(first));
        return '<section class="day-group reveal visible"><div class="day-label"><span>' + F_LONG.format(mStart(first)) + '</span>' + (lbl ? '<span class="' + (lbl === 'Hari ini' ? 'today' : 'text-muted-nx') + '">' + lbl + '</span>' : '') + (title ? '<span class="badge-nx badge-finished">' + title + '</span>' : '') + '</div>' + map[k].map(row).join('') + '</section>';
      }).join('');
    }
    function render() {
      const q = norm(state.q);
      let list = MATCHES.filter(m => {
        const t = tById(m.t);
        return (state.status === 'all' || mStatus(m) === state.status) && (state.game === 'all' || t.game === state.game) &&
          (!q || norm(t.name + ' ' + TEAMS[m.a].name + ' ' + TEAMS[m.b].name + ' ' + m.round).includes(q));
      });
      const active = list.filter(m => mStatus(m) !== 'finished').sort((a, b) => mStart(a) - mStart(b));
      const done = list.filter(m => mStatus(m) === 'finished').sort((a, b) => mStart(b) - mStart(a));
      const live = active.filter(m => mStatus(m) === 'live'), soon = active.filter(m => mStatus(m) !== 'live');
      wrap.innerHTML = (live.length ? '<section class="day-group"><div class="day-label"><span class="today"><span class="pulse-dot d-inline-block me-2"></span>Sedang Live</span></div>' + live.map(row).join('') + '</section>' : '') + groups(soon) + groups(done, 'Selesai');
      $one('#schedEmpty').classList.toggle('d-none', list.length > 0);
      renderChips();
    }
    function renderChips() {
      const c = s => MATCHES.filter(m => s === 'all' || mStatus(m) === s).length;
      chips.innerHTML = [['all', 'Semua'], ['live', 'Live'], ['upcoming', 'Akan Datang'], ['finished', 'Selesai']].map(x => '<button type="button" class="chip' + (state.status === x[0] ? ' active' : '') + '" data-status="' + x[0] + '" aria-pressed="' + (state.status === x[0]) + '">' + (x[0] === 'live' ? '<span class="pulse-dot"></span>' : '') + x[1] + '<span class="count">' + c(x[0]) + '</span></button>').join('');
    }
    $one('#gameSelect').innerHTML = '<option value="all">Semua Game</option>' + GAME_ORDER.map(k => '<option value="' + k + '">' + GAMES[k].name + '</option>').join('');
    chips.addEventListener('click', e => { const b = e.target.closest('[data-status]'); if (b) { state.status = b.dataset.status; render(); } });
    $one('#gameSelect').addEventListener('change', e => { state.game = e.target.value; render(); });
    $one('#schedSearch').addEventListener('input', e => { state.q = e.target.value; render(); });
    $one('#schedReset').addEventListener('click', () => { state.status = 'all'; state.game = 'all'; state.q = ''; $one('#gameSelect').value = 'all'; $one('#schedSearch').value = ''; render(); });
    render();
    setInterval(render, 30000); // status Live/Upcoming diperbarui otomatis
  }

  /* =================================================================
     6D. PESERTA (daftar tim yang sudah mendaftar, dari LocalStorage)
     ================================================================= */
  const maskEmail = e => { const p = String(e).split('@'); return p.length < 2 ? '***' : p[0].slice(0, 2) + '***@' + p[1]; };
  const maskPhone = ph => { const d = String(ph); return d.length < 7 ? '****' : d.slice(0, 4) + '****' + d.slice(-2); };
  const teamAvatar = (name, cls) => '<span class="team-logo ' + (cls || '') + '" style="--c1:#00E5FF;--c2:#0369a1" aria-hidden="true">' + esc(initials(name) || '?') + '</span>';

  function initParticipants() {
    const state = { game: GAME_ORDER.includes(param('game')) ? param('game') : 'all', key: 'createdAt', dir: 'desc', q: '' };
    const cols = [['name', 'Tim'], ['tournament', 'Turnamen'], ['captain', 'Kapten'], ['count', 'Pemain'], ['createdAt', 'Waktu Daftar'], [null, 'Aksi']];

    const rowsAll = () => localRegs().map(r => {
      const t = tById(r.tournamentId);
      return { reg: r, code: r.code, name: r.teamName, captain: r.captain, game: r.game, tournament: t ? t.name : '(turnamen tidak ditemukan)', count: r.members.length, createdAt: r.createdAt };
    });
    function render() {
      const all = rowsAll(), q = norm(state.q);
      // Statistik ringkas (dari seluruh data, tidak terpengaruh filter)
      $one('#pStats').innerHTML = [
        ['bi-people-fill', 'cyan', all.length, 'Tim Terdaftar'],
        ['bi-person-badge-fill', 'purple', all.reduce((s, r) => s + r.count, 0), 'Total Pemain'],
        ['bi-trophy-fill', 'red', new Set(all.map(r => r.reg.tournamentId)).size, 'Turnamen Diikuti']
      ].map(c => '<div class="col-6 col-md-4"><div class="nx-card stat-card" style="--c:var(--' + c[1] + ')"><div class="ico ico-' + c[1] + '"><i class="bi ' + c[0] + '"></i></div><div class="num">' + c[2] + '</div><div class="lbl">' + c[3] + '</div></div></div>').join('');

      // Chip filter game + jumlah tim
      $one('#pTabs').innerHTML = '<button type="button" class="chip" data-game="all">Semua <span class="count">' + all.length + '</span></button>' +
        GAME_ORDER.map(k => '<button type="button" class="chip" data-game="' + k + '"><img src="' + GAMES[k].logo + '" alt="" width="20" height="14" style="object-fit:contain;background:#f3f4f6;border-radius:3px;padding:1px">' + GAMES[k].name + ' <span class="count">' + all.filter(r => r.game === k).length + '</span></button>').join('');
      $all('#pTabs .chip').forEach(c => { const on = c.dataset.game === state.game; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); });

      let rows = all.filter(r => (state.game === 'all' || r.game === state.game) &&
        (!q || [r.name, r.captain, r.tournament, r.code].concat(r.reg.members.map(m => m.name)).some(v => norm(v).includes(q))));
      const k = state.key, d = state.dir === 'asc' ? 1 : -1;
      rows.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * d);

      $one('#pHead').innerHTML = '<tr><th scope="col">#</th>' + cols.map(c => {
        if (!c[0]) return '<th scope="col">' + c[1] + '</th>';
        const on = state.key === c[0];
        return '<th scope="col" class="sortable' + (on ? ' sorted' : '') + '" data-key="' + c[0] + '" tabindex="0" aria-sort="' + (on ? (state.dir === 'asc' ? 'ascending' : 'descending') : 'none') + '">' + c[1] + (on ? '<i class="bi bi-caret-' + (state.dir === 'asc' ? 'up' : 'down') + '-fill"></i>' : '') + '</th>';
      }).join('') + '</tr>';

      $one('#pBody').innerHTML = rows.map((r, i) => '<tr><td>' + (i + 1) + '</td>' +
        '<td><div class="team-cell">' + teamAvatar(r.name, 'sm') + '<div><strong>' + esc(r.name) + '</strong><small class="mono">' + esc(r.code) + '</small></div></div></td>' +
        '<td><div class="team-cell">' + gameLogo(r.game, 'xs') + '<div><strong>' + esc(r.tournament) + '</strong><small>' + esc(GAMES[r.game].short) + '</small></div></div></td>' +
        '<td>' + esc(r.captain) + '</td><td>' + r.count + ' <small class="text-muted-nx">orang</small></td>' +
        '<td>' + fmtDateTime(r.createdAt) + '</td>' +
        '<td><button type="button" class="btn-nx btn-nx-outline btn-sm" data-detail="' + esc(r.code) + '"><i class="bi bi-eye"></i> Detail</button></td></tr>').join('');

      const empty = !rows.length;
      $one('#pTableWrap').classList.toggle('d-none', empty);
      $one('#pEmpty').classList.toggle('d-none', !empty);
      $one('#pEmptyText').textContent = all.length ? 'Tidak ada tim yang cocok dengan filter atau pencarian.' : 'Belum ada tim yang mendaftar. Jadilah tim pertama yang terdaftar!';
      $one('#pEmptyBtn').innerHTML = all.length ? '<button type="button" class="btn-nx btn-nx-outline btn-sm" id="pReset">Reset Filter</button>' : '<a class="btn-nx btn-sm" href="registration.html"><i class="bi bi-send-check"></i> Daftarkan Tim</a>';
      $one('#pCount').textContent = all.length ? 'Menampilkan ' + rows.length + ' dari ' + all.length + ' tim.' : '';
    }

    function detail(code) {
      const r = localRegs().find(x => x.code === code); if (!r) return;
      const t = tById(r.tournamentId), g = GAMES[r.game];
      const kv = (k, v) => '<div class="kv"><span>' + k + '</span><strong>' + v + '</strong></div>';
      $one('#pDetailBody').innerHTML = '<div class="d-flex align-items-center gap-3 mb-3">' + gameLogo(r.game, 'md') + '<div><h3 class="h5 m-0">' + esc(r.teamName) + '</h3><span class="text-muted-nx small">' + esc(t ? t.name : '-') + '</span></div></div>' +
        kv('Kode Pendaftaran', '<span class="mono">' + esc(r.code) + '</span>') + kv('Game', esc(g.name)) + (t ? kv('Jadwal', dateRange(t)) : '') +
        kv('Kapten', esc(r.captain)) + kv('Email', esc(maskEmail(r.email))) + kv('WhatsApp', esc(maskPhone(r.phone))) + kv('Waktu Daftar', fmtDateTime(r.createdAt)) + kv('Status', esc(r.status || 'Terdaftar')) +
        '<h4 class="h6 text-uppercase mt-4 mb-2">Daftar Anggota (' + r.members.length + ')</h4><div class="table-wrap"><table class="nx-table" style="min-width:0"><thead><tr><th>#</th><th>Nama</th><th>' + esc(g.idLabel) + '</th><th>Peran</th></tr></thead><tbody>' +
        r.members.map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(m.name) + '</td><td class="mono">' + esc(m.id) + '</td><td>' + (m.sub ? 'Cadangan' : i === 0 ? 'Kapten' : 'Utama') + '</td></tr>').join('') + '</tbody></table></div>';
      modal('#pDetailModal').show();
    }

    $one('#pTabs').addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) { state.game = b.dataset.game; render(); } });
    const sortBy = th => { if (!th) return; const k = th.dataset.key; state.dir = state.key === k ? (state.dir === 'asc' ? 'desc' : 'asc') : (['createdAt', 'count'].includes(k) ? 'desc' : 'asc'); state.key = k; render(); };
    $one('#pHead').addEventListener('click', e => sortBy(e.target.closest('th[data-key]')));
    $one('#pHead').addEventListener('keydown', e => { if (e.key === 'Enter') sortBy(e.target.closest('th[data-key]')); });
    $one('#pSearch').addEventListener('input', e => { state.q = e.target.value; render(); });
    $one('#pBody').addEventListener('click', e => { const b = e.target.closest('[data-detail]'); if (b) detail(b.dataset.detail); });
    $one('#pEmptyBtn').addEventListener('click', e => { if (e.target.closest('#pReset')) { state.game = 'all'; state.q = ''; $one('#pSearch').value = ''; render(); } });
    window.addEventListener('storage', e => { if (e.key === KEYS.regs) render(); }); // sinkron bila ada tab lain yang mendaftar
    render();
  }

  /* =================================================================
     6E. REGISTRATION
     ================================================================= */
  function regProofHtml(r) {
    const t = tById(r.tournamentId), g = GAMES[r.game];
    const kv = (k, v) => '<div class="kv"><span>' + k + '</span><strong>' + v + '</strong></div>';
    return '<div class="proof"><div class="proof-head"><div><div class="text-muted-nx small text-uppercase">NEXUS ARENA</div><h3 class="h5 m-0">BUKTI PENDAFTARAN</h3></div><span class="proof-stamp"><i class="bi bi-patch-check-fill"></i> TERDAFTAR</span></div>' +
      '<div class="proof-body"><div class="d-flex align-items-center gap-3 mb-3">' + gameLogo(r.game, 'md') + '<div><div class="text-muted-nx small">Kode Pendaftaran</div><div class="proof-code">' + esc(r.code) + '</div></div></div>' +
      kv('Turnamen', esc(t.name)) + kv('Game', esc(g.name)) + kv('Jadwal', dateRange(t)) + kv('Nama Tim', esc(r.teamName)) + kv('Kapten', esc(r.captain)) + kv('Email', esc(r.email)) + kv('WhatsApp', esc(r.phone)) +
      kv('Biaya Pendaftaran', rupiah(t.fee)) + kv('Waktu Daftar', fmtDateTime(r.createdAt)) +
      '<h4 class="h6 text-uppercase mt-4 mb-2">Daftar Anggota</h4><div class="table-wrap"><table class="nx-table" style="min-width:0"><thead><tr><th>#</th><th>Nama</th><th>' + esc(g.idLabel) + '</th></tr></thead><tbody>' +
      r.members.map((m, i) => '<tr><td>' + (m.sub ? 'SUB' : i + 1) + '</td><td>' + esc(m.name) + '</td><td class="mono">' + esc(m.id) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="text-muted-nx small mt-3 mb-0">Simpan bukti ini dan tunjukkan saat check-in. Konfirmasi detail akan dikirim ke email kapten (simulasi).</p></div></div>';
  }

  function initRegistration() {
    const form = $one('#regForm'), gameSel = $one('#fGame'), tSel = $one('#fTournament'), list = $one('#memberList'), alertBox = $one('#formAlert');
    const f = { team: $one('#fTeam'), captain: $one('#fCaptain'), email: $one('#fEmail'), phone: $one('#fPhone'), agree: $one('#fAgree') };
    let lastCaptain = '';

    gameSel.innerHTML = '<option value="">— Pilih game —</option>' + GAME_ORDER.map(k => '<option value="' + k + '">' + GAMES[k].name + ' (' + GAMES[k].mode + ')</option>').join('');

    function fillTournaments(selected) {
      const g = gameSel.value;
      tSel.disabled = !g;
      tSel.innerHTML = '<option value="">' + (g ? '— Pilih turnamen —' : 'Pilih game terlebih dahulu') + '</option>' +
        TOURNAMENTS.filter(t => t.game === g).map(t => '<option value="' + t.id + '"' + (canRegister(t) ? '' : ' disabled') + '>' + esc(t.name) + ' — ' + STATUS[tStatus(t)][0] + (canRegister(t) ? ' (' + (t.slots - filledSlots(t)) + ' slot)' : '') + '</option>').join('');
      if (selected) tSel.value = selected;
    }
    function memberRow(i, sub, v) {
      const g = GAMES[gameSel.value];
      return '<div class="member-row' + (sub ? ' sub' : '') + '"><div class="idx">' + (sub ? 'SUB' : i + 1) + '</div>' +
        '<div class="field"><input type="text" class="form-control m-name" maxlength="30" placeholder="' + (sub ? 'Nama cadangan' : i === 0 ? 'Nama kapten / pemain 1' : 'Nama pemain ' + (i + 1)) + '" aria-label="Nama anggota ' + (i + 1) + '" value="' + esc(v.name) + '"><div class="invalid-feedback"></div></div>' +
        '<div class="field f-id"><input type="text" class="form-control m-id" maxlength="30" placeholder="' + esc(g.idHint) + '" aria-label="' + esc(g.idLabel) + ' anggota ' + (i + 1) + '" value="' + esc(v.id) + '"><div class="invalid-feedback"></div></div>' +
        (sub ? '<button type="button" class="btn-icon" data-remove aria-label="Hapus cadangan"><i class="bi bi-trash3"></i></button>' : '<span></span>') + '</div>';
    }
    const collect = () => $all('.member-row', list).map(r => ({ name: r.querySelector('.m-name').value, id: r.querySelector('.m-id').value, sub: r.classList.contains('sub') }));
    function renderMembers(keepSubs) {
      const key = gameSel.value;
      if (!key) { list.innerHTML = '<div class="empty-state py-4"><i class="bi bi-people"></i>Pilih game untuk menampilkan form anggota tim.</div>'; $one('#memberInfo').classList.add('d-none'); $one('#addSub').classList.add('d-none'); return; }
      const g = GAMES[key], old = collect(), mains = old.filter(m => !m.sub), subs = keepSubs ? old.filter(m => m.sub).slice(0, g.max - g.min) : [];
      let html = '';
      for (let i = 0; i < g.min; i++) html += memberRow(i, false, mains[i] || { name: '', id: '' });
      subs.forEach((s, j) => { html += memberRow(g.min + j, true, s); });
      list.innerHTML = html;
      $one('#memberInfo').classList.remove('d-none');
      $one('#memberInfoText').textContent = g.name + ': wajib ' + g.min + ' pemain utama, boleh menambah maksimal ' + (g.max - g.min) + ' cadangan.';
      $one('#addSub').classList.toggle('d-none', subs.length >= g.max - g.min);
    }
    function renderPreview() {
      const t = tById(tSel.value), box = $one('#tPreview');
      if (!t) { box.innerHTML = '<div class="empty-state py-4"><i class="bi bi-trophy"></i>Pilih turnamen untuk melihat ringkasan.</div>'; return; }
      const filled = filledSlots(t);
      box.innerHTML = '<div class="selected-t mb-3">' + gameLogo(t.game, 'md') + '<div><div class="font-head fw-bold">' + esc(t.name) + '</div>' + tBadge(tStatus(t)) + '</div></div>' +
        '<div class="kv"><span>Tanggal</span><strong>' + dateRange(t) + '</strong></div><div class="kv"><span>Total Hadiah</span><strong class="prize">' + rupiah(t.prize) + '</strong></div><div class="kv"><span>Slot tersisa</span><strong>' + (t.slots - filled) + ' / ' + t.slots + '</strong></div><div class="kv"><span>Biaya</span><strong>' + rupiah(t.fee) + '</strong></div><div class="kv"><span>Ditutup</span><strong>' + fmtDate(tClose(t)) + '</strong></div>';
    }
    function renderMyRegs() {
      const regs = localRegs().slice().reverse(), box = $one('#myRegs');
      box.innerHTML = regs.length ? regs.map(r => '<div class="my-reg">' + gameLogo(r.game, 'sm') + '<div class="meta"><strong>' + esc(r.teamName) + '</strong><small>' + esc(tById(r.tournamentId).name) + ' · ' + esc(r.code) + '</small></div>' +
        '<button type="button" class="btn-icon" data-proof="' + esc(r.code) + '" aria-label="Lihat bukti" title="Lihat bukti"><i class="bi bi-receipt"></i></button><button type="button" class="btn-icon" data-cancel="' + esc(r.code) + '" aria-label="Batalkan pendaftaran" title="Batalkan"><i class="bi bi-trash3"></i></button></div>').join('')
        : '<div class="empty-state py-4"><i class="bi bi-inbox"></i>Belum ada pendaftaran di perangkat ini.</div>';
    }
    function showProof(r) { $one('#proofBody').innerHTML = regProofHtml(r); $one('#proofBody').dataset.code = r.code; modal('#proofModal').show(); }

    // Validasi seluruh form; mengembalikan daftar pesan error
    function validate() {
      const errs = [], put = (input, msg) => { setErr(input, msg); if (msg) errs.push(msg); };
      const team = f.team.value.trim(), cap = f.captain.value.trim(), mail = f.email.value.trim(), ph = cleanPhone(f.phone.value);
      put(f.team, !team ? 'Nama tim wajib diisi.' : team.length < 3 || team.length > 24 ? 'Nama tim 3–24 karakter.' : !/^[\p{L}\p{N}\s.\-'&]+$/u.test(team) ? 'Nama tim hanya boleh huruf, angka, spasi, dan . - \' &' : '');
      put(f.captain, !cap ? 'Nama kapten wajib diisi.' : !RE.person.test(cap) ? 'Nama kapten 3–40 karakter dan hanya berisi huruf.' : '');
      put(f.email, !mail ? 'Email wajib diisi.' : !RE.email.test(mail) ? 'Format email tidak valid (contoh: nama@email.com).' : '');
      put(f.phone, !ph ? 'Nomor WhatsApp wajib diisi.' : !RE.phone.test(ph) ? 'Nomor tidak valid. Gunakan format 08xx / +628xx (10–13 digit).' : '');
      put(gameSel, gameSel.value ? '' : 'Pilih game terlebih dahulu.');
      const t = tById(tSel.value);
      put(tSel, !tSel.value ? 'Pilih turnamen.' : !t || t.game !== gameSel.value ? 'Turnamen tidak sesuai dengan game.' : !canRegister(t) ? 'Pendaftaran turnamen ini sudah ditutup / penuh.' : '');
      if (t && team && localRegs().some(r => r.tournamentId === t.id && norm(r.teamName) === norm(team))) put(f.team, 'Nama tim sudah terdaftar di turnamen ini.');
      if (gameSel.value) {
        const g = GAMES[gameSel.value], seen = {};
        $all('.member-row', list).forEach((row, i) => {
          const n = row.querySelector('.m-name'), d = row.querySelector('.m-id'), idv = d.value.trim();
          put(n, n.value.trim().length < 2 ? 'Nama anggota ' + (i + 1) + ' wajib diisi (min. 2 karakter).' : '');
          let m = '';
          if (!idv) m = g.idLabel + ' anggota ' + (i + 1) + ' wajib diisi.';
          else if (!g.idRe.test(idv)) m = 'Format ' + g.idLabel + ' anggota ' + (i + 1) + ' tidak valid. ' + g.idHint + '.';
          else if (seen[norm(idv)]) m = 'ID anggota ' + (i + 1) + ' duplikat dengan anggota lain.';
          seen[norm(idv)] = true;
          put(d, m);
        });
        if ($all('.member-row:not(.sub)', list).length < g.min) errs.push('Jumlah anggota minimal ' + g.min + ' pemain.');
      }
      put(f.agree, f.agree.checked ? '' : 'Anda harus menyetujui peraturan turnamen.');
      return errs;
    }

    // Event
    gameSel.addEventListener('change', () => { fillTournaments(); renderMembers(true); renderPreview(); setErr(gameSel, ''); });
    tSel.addEventListener('change', () => { renderPreview(); setErr(tSel, ''); });
    $one('#addSub').addEventListener('click', () => {
      const g = GAMES[gameSel.value]; if (!g) return;
      const n = $all('.member-row.sub', list).length; if (n >= g.max - g.min) return;
      list.insertAdjacentHTML('beforeend', memberRow(g.min + n, true, { name: '', id: '' }));
      $one('#addSub').classList.toggle('d-none', n + 1 >= g.max - g.min);
      list.lastElementChild.querySelector('.m-name').focus();
    });
    list.addEventListener('click', e => { const b = e.target.closest('[data-remove]'); if (b) { b.closest('.member-row').remove(); $one('#addSub').classList.remove('d-none'); } });
    list.addEventListener('input', e => { if (e.target.classList.contains('form-control')) setErr(e.target, ''); });
    [f.team, f.captain, f.email, f.phone].forEach(i => i.addEventListener('input', () => setErr(i, '')));
    f.captain.addEventListener('input', () => { // salin nama kapten ke anggota 1 selama belum diubah manual
      const first = list.querySelector('.m-name');
      if (first && (first.value === '' || first.value === lastCaptain)) first.value = f.captain.value;
      lastCaptain = f.captain.value;
    });
    $one('#myRegs').addEventListener('click', e => {
      const p = e.target.closest('[data-proof]'), c = e.target.closest('[data-cancel]');
      if (p) showProof(localRegs().find(r => r.code === p.dataset.proof));
      if (c && confirm('Batalkan pendaftaran ' + c.dataset.cancel + '?')) {
        Store.set(KEYS.regs, localRegs().filter(r => r.code !== c.dataset.cancel));
        renderMyRegs(); fillTournaments(tSel.value); renderPreview(); Toast.show('info', 'Pendaftaran dibatalkan', 'Slot dikembalikan ke turnamen.');
      }
    });
    $one('#proofPrint').addEventListener('click', () => printHtml($one('#proofBody').innerHTML));

    form.addEventListener('submit', e => {
      e.preventDefault();
      const errs = validate();
      if (errs.length) {
        alertBox.innerHTML = '<i class="bi bi-exclamation-octagon-fill fs-5"></i><div><strong>Data belum lengkap / belum valid (' + errs.length + ' masalah)</strong><ul>' + errs.slice(0, 6).map(x => '<li>' + esc(x) + '</li>').join('') + (errs.length > 6 ? '<li>…dan ' + (errs.length - 6) + ' lainnya</li>' : '') + '</ul></div>';
        alertBox.classList.add('show');
        const bad = $one('.is-invalid', form); if (bad) bad.focus({ preventScroll: true });
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        Toast.show('error', 'Pendaftaran gagal', 'Periksa kembali data yang ditandai merah.');
        return;
      }
      alertBox.classList.remove('show');
      const btn = $one('#regSubmit'); btn.disabled = true; btn.innerHTML = '<span class="spinner-nx"></span> Memproses…';
      setTimeout(() => {
        const reg = {
          code: randCode('NXA-REG'), teamName: f.team.value.trim(), captain: f.captain.value.trim(), email: f.email.value.trim().toLowerCase(), phone: cleanPhone(f.phone.value),
          game: gameSel.value, tournamentId: tSel.value, members: collect().map(m => ({ name: m.name.trim(), id: m.id.trim(), sub: m.sub })), createdAt: Date.now(), status: 'Terdaftar'
        };
        const all = localRegs(); all.push(reg);
        btn.disabled = false; btn.innerHTML = '<i class="bi bi-send-check"></i> Daftarkan Tim';
        if (!Store.set(KEYS.regs, all)) { Toast.show('error', 'Gagal menyimpan', 'LocalStorage tidak tersedia di browser ini.'); return; }
        Toast.show('success', 'Pendaftaran berhasil!', 'Tim ' + reg.teamName + ' terdaftar. Kode: ' + reg.code, 6000);
        form.reset(); $all('.is-valid,.is-invalid', form).forEach(x => x.classList.remove('is-valid', 'is-invalid'));
        lastCaptain = ''; renderMembers(false); fillTournaments(); renderPreview(); renderMyRegs(); prefillUser();
        showProof(reg);
      }, 900);
    });
    $one('#resetForm').addEventListener('click', () => setTimeout(() => { alertBox.classList.remove('show'); $all('.is-valid,.is-invalid', form).forEach(x => x.classList.remove('is-valid', 'is-invalid')); $all('.invalid-feedback', form).forEach(x => { x.style.display = 'none'; }); fillTournaments(); renderMembers(false); renderPreview(); prefillUser(); }, 0));

    function prefillUser() { const u = Auth.current(); if (u) { if (!f.captain.value) f.captain.value = u.name; if (!f.email.value) f.email.value = u.email; } }
    // Inisialisasi (mendukung ?t=id-turnamen dari halaman lain)
    const pre = tById(param('t')) || null;
    if (pre) { gameSel.value = pre.game; }
    fillTournaments(pre && canRegister(pre) ? pre.id : '');
    if (pre && !canRegister(pre)) Toast.show('warning', 'Pendaftaran ditutup', pre.name + ' tidak menerima pendaftaran baru.');
    renderMembers(false); renderPreview(); renderMyRegs(); prefillUser();
    document.addEventListener('nx-auth', prefillUser);
  }

  /* =================================================================
     6F. TICKETS
     ================================================================= */
  function qrSvg(text) { // QR "tampilan" (simulasi), dibuat deterministik dari kode
    const N = 25; let seed = 0;
    for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let r = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let on;
      if ((x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7)) {
        const fx = x < 7 ? x : x - (N - 7), fy = y < 7 ? y : y - (N - 7);
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else on = rnd() > .52;
      if (on) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg viewBox="0 0 ' + N + ' ' + N + '" shape-rendering="crispEdges" role="img" aria-label="QR code simulasi"><rect width="' + N + '" height="' + N + '" fill="#fff"/><g fill="#080B14">' + r + '</g></svg>';
  }
  const sold = (evId, key) => Store.get(KEYS.tickets, []).filter(x => x.eventId === evId && x.typeKey === key).reduce((s, x) => s + x.qty, 0);
  const remain = (ev, i) => Math.max(0, ev.stock[i] - sold(ev.id, TICKET_TYPES[i].key));

  function ticketProofHtml(tx) {
    const ev = evById(tx.eventId), kv = (k, v) => '<div class="kv"><span>' + k + '</span><strong>' + v + '</strong></div>';
    return '<div class="proof e-ticket"><div><div class="proof-head"><div><div class="text-muted-nx small text-uppercase">NEXUS ARENA · E-TIKET</div><h3 class="h5 m-0">' + esc(ev.name) + '</h3></div><span class="proof-stamp"><i class="bi bi-check2-circle"></i> LUNAS</span></div>' +
      '<div class="proof-body"><div class="text-muted-nx small">Kode Transaksi</div><div class="proof-code mb-3">' + esc(tx.code) + '</div>' +
      kv('Jenis Tiket', esc(tx.typeName)) + kv('Jumlah', tx.qty + ' tiket') + kv('Jadwal', fmtDateTime(dayAt(ev.day, ev.h))) + kv('Lokasi', esc(ev.venue)) + kv('Pemesan', esc(tx.buyer.name)) + kv('Email', esc(tx.buyer.email)) + kv('Pembayaran', esc(tx.payLabel)) +
      kv('Harga Tiket', tx.qty + ' × ' + rupiah(tx.price)) + kv('Biaya Layanan', rupiah(tx.fee)) + kv('Total Dibayar', '<span class="text-cyan">' + rupiah(tx.total) + '</span>') +
      '<p class="text-muted-nx small mt-3 mb-0">Simulasi transaksi front-end — bukan tiket resmi dan tidak ditagihkan.</p></div></div>' +
      '<div class="stub"><div class="qr">' + qrSvg(tx.code) + '</div><div class="mono small">' + esc(tx.code) + '</div><small class="text-muted-nx text-center">Tunjukkan saat masuk venue</small></div></div>';
  }

  function initTickets() {
    const state = { ev: null, type: null, qty: 1, pay: 'qris' };
    const PAY = { qris: 'QRIS', va: 'Virtual Account', ewallet: 'E-Wallet' };
    const SERVICE_FEE = 2500;
    const tabs = $one('#eventTabs'), banner = $one('#eventBanner'), types = $one('#ticketTypes');
    const ev = () => evById(state.ev);

    tabs.innerHTML = EVENTS.map(e => { const t = tById(e.t); return '<button type="button" class="event-pick" data-ev="' + e.id + '">' + gameLogo(t.game, 'sm') + '<span><strong>' + esc(e.name) + '</strong><small>' + fmtDate(dayAt(e.day, e.h)) + '</small></span></button>'; }).join('');
    function renderEvent() {
      const e = ev(), t = tById(e.t), g = GAMES[t.game];
      $all('.event-pick', tabs).forEach(b => b.classList.toggle('active', b.dataset.ev === e.id));
      banner.style.setProperty('--gc', g.glow);
      banner.innerHTML = gameLogo(t.game, 'md') + '<div class="flex-grow-1"><span class="badge-nx badge-game mb-2">' + esc(g.name) + '</span><h2 class="h4 mb-1">' + esc(e.name) + '</h2><div class="text-muted-nx"><i class="bi bi-geo-alt text-cyan"></i> ' + esc(e.venue) + ' &nbsp; <i class="bi bi-calendar-event text-cyan"></i> ' + fmtDateTime(dayAt(e.day, e.h)) + '</div></div><div id="evCd">' + Countdown.html(true) + '</div>';
      Countdown.bind($one('#evCd .countdown'), dayAt(e.day, e.h));
      renderTypes();
    }
    function renderTypes() {
      const e = ev();
      types.innerHTML = TICKET_TYPES.map((ty, i) => {
        const left = remain(e, i), out = left === 0, sel = state.type === i;
        return '<div class="col-md-4"><article class="nx-card ticket-type' + (sel ? ' selected' : '') + (out ? ' soldout' : '') + '"><span class="tier ' + ty.cls + '">' + ty.name + '</span><div class="price">' + rupiah(e.price[i]) + ' <small>/ tiket</small></div>' +
          '<ul>' + ty.perks.map(p => '<li><i class="bi bi-check2-circle"></i>' + p + '</li>').join('') + '</ul>' +
          '<div class="stock"><span><i class="bi bi-ticket-perforated"></i> Tersisa ' + left + '</span>' + (left > 0 && left <= 20 ? '<span class="badge-nx badge-closing">Hampir habis</span>' : '') + '</div>' +
          '<button type="button" class="btn-nx btn-block mt-3' + (sel ? ' btn-nx-cyan' : '') + '" data-buy="' + i + '"' + (out ? ' disabled' : '') + '>' + (out ? 'Habis' : sel ? '<i class="bi bi-check2"></i> Dipilih' : '<i class="bi bi-cart-plus"></i> Beli Tiket') + '</button></article></div>';
      }).join('');
      renderSummary();
    }
    function renderSummary() {
      const e = ev(), has = state.type !== null;
      $one('#sumEmpty').classList.toggle('d-none', has); $one('#sumForm').classList.toggle('d-none', !has);
      if (!has) return;
      const ty = TICKET_TYPES[state.type], price = e.price[state.type], left = remain(e, state.type);
      state.qty = Math.min(Math.max(1, state.qty), Math.min(5, left));
      $one('#sumEvent').textContent = e.name; $one('#sumType').textContent = ty.name; $one('#qtyInput').value = state.qty;
      const sub = price * state.qty;
      $one('#sumLines').innerHTML = '<div class="kv"><span>' + state.qty + ' × ' + ty.name + '</span><strong>' + rupiah(sub) + '</strong></div><div class="kv"><span>Biaya layanan</span><strong>' + rupiah(SERVICE_FEE) + '</strong></div>';
      $one('#sumTotal').textContent = rupiah(sub + SERVICE_FEE);
    }
    function renderMy() {
      const txs = Store.get(KEYS.tickets, []).slice().reverse(), box = $one('#myTickets');
      box.innerHTML = txs.length ? txs.map(x => '<div class="my-ticket"><i class="bi bi-ticket-perforated-fill fs-3 text-cyan"></i><div class="meta"><strong>' + esc(x.eventName) + '</strong><small>' + esc(x.typeName) + ' × ' + x.qty + ' · ' + rupiah(x.total) + ' · ' + esc(x.code) + '</small></div><button type="button" class="btn-nx btn-nx-outline btn-sm" data-view="' + esc(x.code) + '">Lihat</button></div>').join('')
        : '<div class="empty-state py-4"><i class="bi bi-ticket-perforated"></i>Belum ada transaksi tiket di perangkat ini.</div>';
    }
    function select(id) { state.ev = id; state.type = null; state.qty = 1; renderEvent(); }
    function prefill() { const u = Auth.current(); if (u) { if (!$one('#bName').value) $one('#bName').value = u.name; if (!$one('#bEmail').value) $one('#bEmail').value = u.email; } }

    tabs.addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (b) select(b.dataset.ev); });
    types.addEventListener('click', e => {
      const b = e.target.closest('[data-buy]'); if (!b) return;
      state.type = +b.dataset.buy; state.qty = 1; renderTypes();
      Toast.show('info', 'Tiket ' + TICKET_TYPES[state.type].name + ' dipilih', 'Lengkapi data pemesan di ringkasan pemesanan.', 2600);
      if (window.innerWidth < 992) $one('#summaryCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $one('#qtyMinus').addEventListener('click', () => { state.qty--; renderSummary(); });
    $one('#qtyPlus').addEventListener('click', () => { const left = remain(ev(), state.type); if (state.qty >= Math.min(5, left)) Toast.show('warning', 'Batas pembelian', 'Maksimal 5 tiket per transaksi atau sesuai stok.'); state.qty++; renderSummary(); });
    $all('input[name="pay"]').forEach(r => r.addEventListener('change', () => { state.pay = r.value; $all('.pay-opt').forEach(o => o.classList.toggle('active', o.querySelector('input').checked)); }));
    ['bName', 'bEmail', 'bPhone'].forEach(id => $one('#' + id).addEventListener('input', e => setErr(e.target, '')));
    $one('#myTickets').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) openProof(Store.get(KEYS.tickets, []).find(x => x.code === b.dataset.view)); });
    $one('#ticketPrint').addEventListener('click', () => printHtml($one('#ticketBody').innerHTML));
    function openProof(tx) { $one('#ticketBody').innerHTML = ticketProofHtml(tx); modal('#ticketModal').show(); }

    $one('#checkoutForm').addEventListener('submit', e => {
      e.preventDefault();
      const n = $one('#bName'), m = $one('#bEmail'), p = $one('#bPhone'); let bad = 0;
      const chk = (i, msg) => { setErr(i, msg); if (msg) bad++; };
      chk(n, n.value.trim().length < 3 ? 'Nama pemesan minimal 3 karakter.' : '');
      chk(m, !RE.email.test(m.value.trim()) ? 'Format email tidak valid.' : '');
      chk(p, !RE.phone.test(cleanPhone(p.value)) ? 'Nomor WhatsApp tidak valid (08xx / +628xx).' : '');
      if (state.type === null) { Toast.show('warning', 'Pilih tiket dulu', 'Klik tombol Beli Tiket pada salah satu jenis tiket.'); return; }
      if (bad) { Toast.show('error', 'Data pemesan belum valid', 'Periksa kolom yang ditandai merah.'); return; }
      const e0 = ev(), left = remain(e0, state.type);
      if (state.qty > left) { Toast.show('error', 'Stok tidak cukup', 'Tersisa ' + left + ' tiket.'); renderTypes(); return; }
      const btn = $one('#payBtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner-nx"></span> Memproses pembayaran…';
      setTimeout(() => {
        const ty = TICKET_TYPES[state.type], price = e0.price[state.type];
        const tx = { code: randCode('NXA-TKT'), eventId: e0.id, eventName: e0.name, typeKey: ty.key, typeName: ty.name, qty: state.qty, price: price, fee: SERVICE_FEE, total: price * state.qty + SERVICE_FEE, buyer: { name: n.value.trim(), email: m.value.trim().toLowerCase(), phone: cleanPhone(p.value) }, payLabel: PAY[state.pay], createdAt: Date.now() };
        const all = Store.get(KEYS.tickets, []); all.push(tx);
        btn.disabled = false; btn.innerHTML = '<i class="bi bi-lock"></i> Bayar Sekarang';
        if (!Store.set(KEYS.tickets, all)) { Toast.show('error', 'Gagal menyimpan', 'LocalStorage tidak tersedia.'); return; }
        Toast.show('success', 'Pembayaran berhasil!', state.qty + ' tiket ' + ty.name + ' — ' + tx.code, 6000);
        state.type = null; state.qty = 1; renderTypes(); renderMy(); openProof(tx);
      }, 1400);
    });

    const first = evById(param('event')) ? param('event') : EVENTS[0].id;
    select(first); renderMy(); prefill(); document.addEventListener('nx-auth', prefill);
  }

  /* =================================================================
     6G. LOGIN & REGISTER AKUN
     ================================================================= */
  function initLogin() {
    const loginF = $one('#loginForm'), regF = $one('#signupForm'), box = $one('#authForms'), done = $one('#authDone');
    const safeNext = () => { const n = param('next'); return n && /^[a-z0-9\-]+\.html(\?.*)?$/i.test(n) ? n : 'index.html'; };
    function show(which) {
      loginF.classList.toggle('d-none', which !== 'login'); regF.classList.toggle('d-none', which !== 'signup');
      $all('#authSwitch button').forEach(b => { const on = b.dataset.show === which; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
    }
    function refresh() {
      const u = Auth.current();
      box.classList.toggle('d-none', !!u); done.classList.toggle('d-none', !u);
      if (u) { $one('#doneName').textContent = u.name; $one('#doneEmail').textContent = u.email; $one('#doneAvatar').textContent = initials(u.name).slice(0, 2) || 'U'; }
    }
    $all('#authSwitch button').forEach(b => b.addEventListener('click', () => show(b.dataset.show)));
    $all('[data-switch]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.switch); }));
    $all('.pw-toggle').forEach(b => b.addEventListener('click', () => { const i = $one('#' + b.dataset.target); const showing = i.type === 'text'; i.type = showing ? 'password' : 'text'; b.innerHTML = '<i class="bi bi-eye' + (showing ? '' : '-slash') + '"></i>'; }));
    $one('#fillDemo').addEventListener('click', () => { $one('#lEmail').value = 'demo@nexusarena.id'; $one('#lPass').value = 'demo1234'; $all('#loginForm .is-invalid').forEach(i => setErr(i, '')); Toast.show('info', 'Akun demo terisi', 'Klik Masuk untuk melanjutkan.', 2500); });
    $all('#loginForm input, #signupForm input').forEach(i => i.addEventListener('input', () => setErr(i, '')));

    $one('#sPass').addEventListener('input', e => {
      const v = e.target.value; let s = 0;
      if (v.length >= 8) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
      const bar = $one('#pwBar'); bar.style.width = (v ? Math.max(1, s) * 25 : 0) + '%'; bar.style.background = ['', '#FF4655', '#F59E0B', '#00E5FF', '#22C55E'][v ? Math.max(1, s) : 0];
      $one('#pwText').textContent = v ? ['', 'Lemah', 'Cukup', 'Bagus', 'Kuat'][Math.max(1, s)] : '';
    });
    loginF.addEventListener('submit', e => {
      e.preventDefault();
      const em = $one('#lEmail'), pw = $one('#lPass'); let bad = 0;
      if (!RE.email.test(em.value.trim())) { setErr(em, 'Masukkan email yang valid.'); bad++; }
      if (!pw.value) { setErr(pw, 'Password wajib diisi.'); bad++; }
      if (bad) { Toast.show('error', 'Gagal masuk', 'Lengkapi email dan password dengan benar.'); return; }
      const r = Auth.login(em.value, pw.value);
      if (!r.ok) { setErr(r.field === 'email' ? em : pw, r.msg); Toast.show('error', 'Gagal masuk', r.msg); return; }
      Toast.show('success', 'Berhasil masuk', 'Selamat datang, ' + r.user.name + '!');
      renderNavbar(); refresh(); document.dispatchEvent(new Event('nx-auth'));
      setTimeout(() => { location.href = safeNext(); }, 1100);
    });
    regF.addEventListener('submit', e => {
      e.preventDefault();
      const n = $one('#sName'), em = $one('#sEmail'), pw = $one('#sPass'), c = $one('#sConfirm'), ag = $one('#sAgree'); let bad = 0;
      const chk = (i, msg) => { setErr(i, msg); if (msg) bad++; };
      chk(n, !RE.person.test(n.value.trim()) ? 'Nama lengkap 3–40 karakter, hanya huruf.' : '');
      chk(em, !RE.email.test(em.value.trim()) ? 'Format email tidak valid.' : '');
      chk(pw, pw.value.length < 8 ? 'Password minimal 8 karakter.' : !/\d/.test(pw.value) || !/[A-Za-z]/.test(pw.value) ? 'Password harus mengandung huruf dan angka.' : '');
      chk(c, c.value !== pw.value ? 'Konfirmasi password tidak sama.' : '');
      chk(ag, ag.checked ? '' : 'Anda harus menyetujui syarat & ketentuan.');
      if (bad) { Toast.show('error', 'Pendaftaran akun gagal', 'Periksa kolom yang ditandai merah.'); return; }
      const r = Auth.register(n.value, em.value, pw.value);
      if (!r.ok) { setErr(em, r.msg); Toast.show('error', 'Pendaftaran akun gagal', r.msg); return; }
      Toast.show('success', 'Akun berhasil dibuat', 'Selamat bergabung, ' + r.user.name + '!');
      renderNavbar(); refresh(); document.dispatchEvent(new Event('nx-auth'));
      setTimeout(() => { location.href = safeNext(); }, 1200);
    });
    $one('#doneLogout').addEventListener('click', () => { Auth.logout(); renderNavbar(); refresh(); show('login'); Toast.show('info', 'Anda telah keluar', 'Sampai jumpa di arena!'); });
    document.addEventListener('nx-auth', refresh);
    show(param('mode') === 'signup' ? 'signup' : 'login'); refresh();
  }

  /* =================================================================
     7. ROUTER — jalankan inisialisasi sesuai halaman
     ================================================================= */
  $(function () {
    Auth.seed();
    renderNavbar(); renderFooter(); initGlobalFx();
    const pages = { home: initHome, tournament: initTournament, schedule: initSchedule, participants: initParticipants, registration: initRegistration, tickets: initTickets, login: initLogin };
    const init = pages[document.body.dataset.page];
    if (init) init();
    initReveal();
  });
})(jQuery);
