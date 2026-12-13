# NEXUS ARENA — Event & Ticket Management E-Sport Tournament

> **Bertanding. Taklukkan. Jadilah Legenda.** (Compete. Conquer. Become a Legend.)

Website platform turnamen e-sport berbasis **front-end murni** (HTML5, CSS3, JavaScript, jQuery, Bootstrap 5, LocalStorage). Tanpa backend dan tanpa database.

## Cara Menjalankan

1. Ekstrak folder `nexus-arena/`.
2. Buka `index.html` langsung di browser **atau** gunakan *Live Server* di Visual Studio Code.
3. Tidak perlu internet — Bootstrap, jQuery, Bootstrap Icons, dan font sudah disertakan di `assets/`.

## Halaman

| File | Isi |
|---|---|
| `index.html` | Hero + countdown, Featured Tournament, Statistik, Upcoming Matches, Why Choose Us, Footer |
| `tournament.html` | Daftar turnamen, filter game, pencarian, urutkan, modal detail (deskripsi, peraturan, syarat, jadwal, hadiah) |
| `schedule.html` | Jadwal pertandingan dengan badge **Upcoming / Live / Finished**, filter status/game/pencarian |
| `participants.html` | Daftar tim peserta yang sudah mendaftar: statistik, filter game, pencarian, urutkan, modal detail anggota |
| `registration.html` | Form pendaftaran tim + validasi lengkap + bukti pendaftaran |
| `tickets.html` | Pembelian tiket, ringkasan pemesanan, e-ticket (QR simulasi), riwayat tiket |
| `login.html` | Login & registrasi akun (simulasi), logout |

## Struktur Folder

```
nexus-arena/
├── index.html · tournament.html · schedule.html · participants.html
├── registration.html · tickets.html · login.html
├── style.css          → seluruh styling (design token di :root)
├── script.js          → seluruh logika (data, halaman, validasi, storage)
├── README.md
└── assets/
    ├── images/        → logo game, logo-nexus, banner.jpg, team/
    ├── icons/         → favicon
    ├── fonts/         → Chakra Petch & Barlow (lokal)
    └── vendor/        → bootstrap, jquery, bootstrap-icons (lokal)
```

## Mengganti Gambar Sendiri

Semua gambar ada di `assets/images/`. **Cukup timpa file dengan nama yang sama.**

| File | Keterangan |
|---|---|
| `mobile-legends.png`, `valorant.png`, `free-fire.png` | Logo game utama (dari gambar yang Anda berikan) |
| `pubg-mobile.png`, `efootball.png` | Logo tambahan (juga Anda lampirkan) |
| `logo-nexus.png` / `logo-nexus.svg` | Logo NEXUS ARENA — **placeholder**, ganti dengan logo Anda |
| `banner.jpg` | Background hero & header halaman (gambar arena Anda) |
| `banner-tournament.jpg` | Banner halaman Turnamen (tombol "Daftar Sekarang" pada gambar sudah dibuat bisa diklik) |
| `team/` | Foto/logo tim (opsional) |

Logo ditampilkan dengan `object-fit: contain` di atas *plate* terang sehingga bentuk dan proporsinya tidak berubah, dan logo berwarna hitam (Free Fire, PUBG, eFootball) tetap terbaca di tema gelap.

**Foto tim:** di `script.js` bagian `TEAMS`, isi properti `img`, misalnya `img: 'assets/images/team/nw.png'`.

## Data & LocalStorage

| Key | Isi |
|---|---|
| `nx_registrations` | Pendaftaran tim (juga jadi sumber data halaman Peserta) |
| `nx_tickets` | Transaksi tiket |
| `nx_users` / `nx_session` | Akun & sesi login (simulasi) |
| `nx_newsletter` | Email newsletter |

- Akun demo: **demo@nexusarena.id** / **demo1234**.
- Tombol **Reset Demo Data** di footer menghapus semua data di atas.
- Jumlah slot turnamen dan stok tiket ikut berubah sesuai pendaftaran/pembelian yang tersimpan.
- Autentikasi hanya **simulasi** (password hanya di-encode). Jangan dipakai untuk data asli.

## Data Turnamen

Semua data (turnamen, tim, jadwal, event tiket) ada di bagian **1. DATA** pada `script.js`. Tanggal bersifat **relatif terhadap hari ini** (mis. `startDay: 6` = 6 hari lagi) sehingga countdown dan status Live/Upcoming selalu hidup saat demo. Ganti ke tanggal tetap dengan mengubah fungsi `tStart`, `tEnd`, `tClose`, dan `mStart`.

## Aturan Validasi Pendaftaran

- Nama tim 3–24 karakter, unik per turnamen.
- Email valid; WhatsApp format Indonesia (`08xx`, `628xx`, `+628xx`).
- Jumlah anggota mengikuti game: MLBB & Valorant 5 (+1 cadangan), Free Fire & PUBG Mobile 4 (+1), eFootball 2 (+1).
- Format ID pemain per game (mis. Valorant `Nama#TAG`, Free Fire 8–12 digit), ID tidak boleh duplikat.

## Fitur JavaScript / jQuery

DOM manipulation, event listener, if/else, looping, object & array, form validation, LocalStorage, search & filter, modal (Bootstrap), toast notification, hamburger menu, countdown timer, dan jQuery (animasi counter statistik, back-to-top, smooth scroll, efek scroll navbar).

## Catatan

- Sosial media di footer: Instagram `habib_0145`, WhatsApp `085735021998`, TikTok `abdiiii_14`, YouTube `MuhammadAbdiHabibillah`, Discord `habib053261` (klik ikon Discord = salin username). Ubah di fungsi `renderFooter()` pada `script.js`.
- Seluruh teks antarmuka memakai Bahasa Indonesia.
- Logo game adalah milik masing-masing pemegang merek.
- Tim, turnamen, dan angka pada website ini adalah data fiktif untuk keperluan demo.
