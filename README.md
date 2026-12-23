# Liga Badminton Kantor

Website pelacakan liga badminton kantor berbasis **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma ORM (SQLite)**.

## Fitur Utama

- **Klasemen Individu & Poin Kehadiran**:
  - Default aturan Rabu kantor: **2 Set × 21 Poin** (deuce max 30) — **Menang (2–0) = +2 poin**, **Imbang (1–1) = +1 poin**, **Kalah (0–2) = 0 poin**, plus **+1 poin kehadiran** setiap hadir di Matchday.
  - Format skor (2 Set × 21, 1 Set × 30, Best-of-3 × 21) & bobot poin dapat dikonfigurasi per musim.
  - Tie-breaker otomatis: Total Poin → Selisih Set → Selisih Skor → Win Rate → Total Poin Dicetak.
- **Matchday Rabu & Indikator Kuota 2 Match**:
  - Check-in kehadiran pemain (`+1 poin`) dan pantau indikator jatah `x/2` match per pemain per Rabu.
  - Tombol **Acak Pasangan Adil** (memprioritaskan pemain hadir dengan jumlah main paling sedikit).
  - Mendukung match resmi liga maupun match Exhibition (tambahan).
- **Live Scoreboard Digital di Lapangan**:
  - Tampilan responsif layar penuh untuk HP/tablet di pinggir lapangan.
  - Ketuk layar +1, Undo, indikator servis otomatis, tukar sisi otomatis antar set, deteksi Deuce / Set Point / Match Point, dan simpan langsung ke Matchday & Klasemen.
- **Statistik Mendalam, H2H, Partner Chemistry & Awards**:
  - Profil pemain lengkap dengan **Grafik Tren Poin Kumulatif per Rabu**, Win Streak, Partner Chemistry, dan Rekor Lawan.
  - **Head-to-Head Explorer**: Bandingkan 2 pemain baik saat saling berhadapan (Versus) maupun saat satu tim (Duet).
  - **Awards & Badges Otomatis**: MVP Pemuncak, Paling Rajin Rabu, Win Streak Terpanjang, Mesin Poin, Duet Maut, dan Spesialis Imbang 1–1.
- **Akses Publik View-Only + Panel Admin**:
  - Semua karyawan bebas melihat klasemen, statistik, H2H, dan scoreboard tanpa login.
  - Panel Admin terproteksi cookie HTTP-only JWT untuk kelola pemain, musim, matchday, skor, identitas liga, dan reset data contoh.

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`.

### Akun Admin Default (Demo)
- **Username**: `admin`
- **Password**: `admin123`

*(Dapat diubah kapan saja melalui halaman **Admin → Password & Reset**.)*

## Migrasi ke PostgreSQL / Supabase (Saat Deploy Online)

1. Ubah `provider = "sqlite"` menjadi `provider = "postgresql"` di `prisma/schema.prisma`.
2. Ganti `DATABASE_URL` di `.env` (atau Environment Variables Vercel) dengan connection string PostgreSQL / Supabase.
3. Jalankan `npx prisma db push` dan `npm run db:seed`.
