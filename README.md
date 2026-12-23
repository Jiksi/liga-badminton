# Liga Badminton

Website pelacakan liga badminton berbasis **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Prisma ORM (SQLite) + Inkfolk Avatars**, dengan tampilan clean bergaya Premier League.

## Fitur Utama

- **Halaman Utama Fokus Klasemen (`/`):**
  - Desain tabel klasemen bersih bergaya Premier League dengan kolom posisi & pemain *sticky* di layar mobile.
  - **Ikon Award Interaktif di Samping Nama**: *MVP Pemuncak*, *Paling Rajin*, *On Fire (Win Streak)*, *Mesin Poin*, *Duet Maut*, *Tak Terkalahkan*, dan *Spesialis Seri* lengkap dengan popover/tooltip detail metrik dan legenda di bawah klasemen.
  - Default aturan: **2 Set × 21 Poin** (deuce maks 30) — **Menang (2–0) = +2 poin**, **Imbang (1–1) = +1 poin**, **Kalah (0–2) = 0 poin**, plus **+1 poin kehadiran** setiap hadir di Matchday.
- **Pusat Statistik, Awards & Head-to-Head (`/stats`):**
  - Ringkasan KPI musim (Pemain Aktif, Total Matchday, Laga Selesai, Laga Live/Menunggu).
  - Podium Top 3 & tampilan kartu **Awards & Sorotan Musim** secara lengkap.
  - Peringkat **Partner Chemistry** seluruh pasangan ganda.
  - **Head-to-Head Explorer** untuk membandingkan 2 pemain baik saat saling berhadapan (*Versus*) maupun saat satu tim (*Duet*).
- **Kustomisasi Branding Liga (Logo & Warna Tema):**
  - Unggah/pilih gambar **Logo Website** sendiri (PNG/JPG/SVG/WebP) dengan opsi reset ke logo default.
  - Pilih **Warna Tema Website** melalui preset palet olahraga (*Premier Purple*, *Court Emerald*, *Royal Championship*, *Crimson Arena*, *Slate Editorial*, *Trophy Amber*) atau pemilih warna kustom (`#RRGGBB`) yang otomatis menyesuaikan Light Mode & Dark Mode.
- **Data Pemain Ringkas & Avatar Inkfolk (`/players`):**
  - Data pemain fokus pada nama dan avatar vektor deterministik dari **[Inkfolk](https://ink-folk.vercel.app)** (`folk`, `studio`, `clay`, `pop`, `doodle`, `ink`).
  - Profil individu lengkap dengan grafik tren poin kumulatif per sesi, partner chemistry, dan rekor lawan.
- **Matchday & Input Skor (`/matchdays`):**
  - Check-in kehadiran pemain (`+1 poin`), indikator kuota laga harian, dan tombol **Acak Pasangan Adil**.
  - Input skor akhir pertandingan (Set 1, Set 2, Set 3) langsung dari halaman Matchday dan otomatis memperbarui klasemen.
- **Dukungan PWA (Progressive Web App):**
  - Web App Manifest (`/manifest.webmanifest`), ikon aplikasi (`192x192`, `512x512`, `maskable`, & `apple-touch-icon`), dan Service Worker (`/sw.js`) dengan strategi *network-first* untuk API.
  - Ajakan install otomatis di browser mobile (dialog native `beforeinstallprompt` di Android dan panduan *Add to Home Screen* di Safari iOS) dengan cooldown dismiss di `localStorage`.

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`.

### Akun Admin Default (Pengembangan)
- **Username**: `admin`
- **Password**: `admin123`

*(Dapat diubah kapan saja melalui halaman **Admin → Keamanan & Reset**.)*
