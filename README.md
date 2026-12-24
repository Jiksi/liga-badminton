# Liga Badminton

🇮🇩 **Bahasa Indonesia** | [🇬🇧 English](./README.en.md)

Website pelacakan liga badminton berbasis **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Prisma ORM (SQLite) + Inkfolk Avatars**, dengan tampilan bersih bergaya Premier League. Cocok digunakan untuk komunitas, klub, maupun liga badminton kantor.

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

---

## Prasyarat

- **Menjalankan lokal**: [Node.js](https://nodejs.org/) v22+ dan `npm`
- **Menjalankan via container**: [Docker](https://www.docker.com/) (opsional dengan Docker Compose)

---

## Menjalankan Secara Lokal

1. **Clone repositori**
   ```bash
   git clone https://github.com/Jiksi/liga-badminton.git
   cd liga-badminton
   ```

2. **Buat file `.env`**
   ```env
   DATABASE_URL="file:./dev.db"
   AUTH_SECRET="ganti-dengan-string-acak-yang-panjang"
   ```

3. **Install dependensi, siapkan database, dan jalankan**
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run db:seed   # Opsional: isi data contoh (12 pemain, 1 musim, & matchday)
   npm run dev
   ```

4. Buka `http://localhost:3000` di browser.

---

## Menjalankan dengan Docker (Self-Hosting)

Container Docker otomatis menyinkronkan skema SQLite (`prisma db push`) dan membuat akun admin awal saat startup jika database masih kosong.

> **Catatan Arsitektur:** Image bawaan di GitHub Container Registry (`ghcr.io/jiksi/liga-badminton:latest`) di-build untuk **`linux/arm64`** (cocok untuk server ARM seperti Raspberry Pi, Oracle Cloud ARM, atau Apple Silicon). Jika server kamu menggunakan `amd64`/`x86_64`, build image secara lokal dengan `docker build -t liga-badminton .`.

### Menggunakan Docker Compose

Buat file `docker-compose.yml`:

```yaml
services:
  liga-badminton:
    image: ghcr.io/jiksi/liga-badminton:latest
    # Untuk server amd64/x86_64, ganti `image:` di atas dengan `build: .`
    container_name: liga-badminton
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      AUTH_SECRET: "ganti-dengan-secret-acak-minimal-32-karakter"
      INITIAL_ADMIN_USERNAME: "admin"
      INITIAL_ADMIN_PASSWORD: "ganti-password-awal"
    volumes:
      - liga_data:/data

volumes:
  liga_data:
```

Lalu jalankan:

```bash
docker compose up -d
```

> Pastikan volume `/data` selalu di-mount karena `DATABASE_URL` default di dalam container mengarah ke `file:/data/prod.db`.

---

## Variabel Lingkungan

| Variabel | Wajib | Default | Keterangan |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Ya (lokal) | `file:/data/prod.db` (Docker) | Lokasi database SQLite Prisma (contoh lokal: `file:./dev.db`). |
| `AUTH_SECRET` | Disarankan | Fallback dev | Secret key untuk signing token JWT sesi admin. Wajib diisi nilai acak di production. |
| `INITIAL_ADMIN_USERNAME` | Tidak | `admin` | Username admin awal saat container Docker dijalankan pertama kali (jika tabel admin kosong). |
| `INITIAL_ADMIN_PASSWORD` | Tidak | `admin123` | Password admin awal saat container Docker dijalankan pertama kali. |

---

## Akun Admin & Mulai Cepat

### Akun Admin Default
- **Username**: `admin`
- **Password**: `admin123`

*(Untuk keamanan di production, segera ubah password melalui halaman **Admin → Keamanan & Reset** atau atur `INITIAL_ADMIN_PASSWORD` sebelum pertama kali menjalankan container.)*

### Alur Penggunaan Singkat
1. Buka halaman **Admin** dan login menggunakan akun admin.
2. Sesuaikan **Nama Liga, Venue, Logo, dan Warna Tema** sesuai komunitasmu.
3. Tambahkan daftar **Pemain** di menu `/players`.
4. Buat **Season** baru, lalu buat **Matchday** di `/matchdays`.
5. Tandai kehadiran pemain (`+1 poin`), gunakan **Acak Pasangan Adil** untuk membagi pertandingan, lalu masukkan skor langsung dari halaman Matchday — klasemen dan statistik akan otomatis terbarui.

---

## Skrip yang Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js |
| `npm run build` | Generate Prisma Client dan build aplikasi production |
| `npm run start` | Menjalankan hasil build production |
| `npm run lint` | Menjalankan ESLint |
| `npm run db:push` | Menyinkronkan `prisma/schema.prisma` ke database SQLite |
| `npm run db:seed` | Mengisi database dengan data contoh (pemain, musim, dan matchday) |
| `npm run db:reset` | Mereset database dan menjalankan ulang seed data contoh |
