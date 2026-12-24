# Liga Badminton

[🇮🇩 Bahasa Indonesia](./README.md) | 🇬🇧 **English**

A badminton league tracking web app built with **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Prisma ORM (SQLite) + Inkfolk Avatars**, featuring a clean Premier League-inspired UI. Great for communities, clubs, and office badminton leagues.

## Key Features

- **Standings-First Home Page (`/`):**
  - Clean Premier League-style standings table with sticky rank & player columns on mobile screens.
  - **Interactive Award Badges Next to Player Names**: *MVP Pemuncak* (Top MVP), *Paling Rajin* (Most Active), *On Fire (Win Streak)*, *Mesin Poin* (Point Machine), *Duet Maut* (Best Duo), *Tak Terkalahkan* (Unbeaten), and *Spesialis Seri* (Draw Specialist), complete with metric detail popovers/tooltips and a legend below the table.
  - Default scoring rules: **2 Sets × 21 Points** (deuce max 30) — **Win (2–0) = +2 pts**, **Draw (1–1) = +1 pt**, **Loss (0–2) = 0 pts**, plus **+1 attendance point** per Matchday check-in.
- **Stats, Awards & Head-to-Head Hub (`/stats`):**
  - Season KPI summary (Active Players, Total Matchdays, Completed Matches, Live/Upcoming Matches).
  - Top 3 Podium & full **Season Awards & Highlights** cards.
  - **Partner Chemistry** rankings for all doubles pairings.
  - **Head-to-Head Explorer** to compare any two players both as opponents (*Versus*) and as teammates (*Duet*).
- **League Branding Customization (Logo & Theme Color):**
  - Upload a custom **Website Logo** (PNG/JPG/SVG/WebP) with an option to reset to default.
  - Choose a **Theme Color** from sport presets (*Premier Purple*, *Court Emerald*, *Royal Championship*, *Crimson Arena*, *Slate Editorial*, *Trophy Amber*) or a custom hex color (`#RRGGBB`) that automatically adapts to Light & Dark Mode.
- **Compact Player Profiles & Inkfolk Avatars (`/players`):**
  - Focused player cards with deterministic vector avatars from **[Inkfolk](https://ink-folk.vercel.app)** (`folk`, `studio`, `clay`, `pop`, `doodle`, `ink`).
  - Individual player pages with cumulative points trend charts, partner chemistry, and opponent records.
- **Matchday & Score Entry (`/matchdays`):**
  - Player attendance check-in (`+1 pt`), daily match quota indicator, and **Fair Pair Shuffle** (*Acak Pasangan Adil*) generator.
  - Enter set scores (Set 1, Set 2, Set 3) directly on the Matchday page to automatically update standings.
- **PWA (Progressive Web App) Support:**
  - Web App Manifest (`/manifest.webmanifest`), app icons (`192x192`, `512x512`, `maskable`, & `apple-touch-icon`), and Service Worker (`/sw.js`) with a *network-first* strategy for API routes.
  - Automatic mobile install prompt (native `beforeinstallprompt` on Android and *Add to Home Screen* guide on iOS Safari) with `localStorage` dismiss cooldown.

---

## Prerequisites

- **Local setup**: [Node.js](https://nodejs.org/) v22+ and `npm`
- **Container setup**: [Docker](https://www.docker.com/) (optionally with Docker Compose)

---

## Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/Jiksi/liga-badminton.git
   cd liga-badminton
   ```

2. **Create a `.env` file**
   ```env
   DATABASE_URL="file:./dev.db"
   AUTH_SECRET="replace-with-a-long-random-secret"
   ```

3. **Install dependencies, initialize the database, and start the dev server**
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run db:seed   # Optional: populate sample data (12 players, 1 season, & matchdays)
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

---

## Running with Docker (Self-Hosting)

The Docker container automatically syncs the SQLite schema (`prisma db push`) and creates the initial admin account on startup if the database is empty.

> **Architecture Note:** The pre-built image on GitHub Container Registry (`ghcr.io/jiksi/liga-badminton:latest`) targets **`linux/arm64`** (ideal for ARM servers such as Raspberry Pi, Oracle Cloud ARM, or Apple Silicon). If your host is `amd64`/`x86_64`, build the image locally using `docker build -t liga-badminton .`.

### Using Docker Compose

Create a `docker-compose.yml` file:

```yaml
services:
  liga-badminton:
    image: ghcr.io/jiksi/liga-badminton:latest
    # On amd64/x86_64 hosts, replace `image:` above with `build: .`
    container_name: liga-badminton
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      AUTH_SECRET: "replace-with-a-random-secret-at-least-32-chars"
      INITIAL_ADMIN_USERNAME: "admin"
      INITIAL_ADMIN_PASSWORD: "change-initial-password"
    volumes:
      - liga_data:/data

volumes:
  liga_data:
```

Then start it:

```bash
docker compose up -d
```

> Make sure to persist `/data` as a volume, since the default `DATABASE_URL` inside the container points to `file:/data/prod.db`.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Yes (local) | `file:/data/prod.db` (Docker) | Prisma SQLite database path (e.g. `file:./dev.db` locally). |
| `AUTH_SECRET` | Recommended | Dev fallback | Secret key used to sign admin JWT session tokens. Set a random value in production. |
| `INITIAL_ADMIN_USERNAME` | No | `admin` | Initial admin username created on first Docker startup (when no admin exists). |
| `INITIAL_ADMIN_PASSWORD` | No | `admin123` | Initial admin password created on first Docker startup. |

---

## Default Admin Account & Quick Start

### Default Admin Credentials
- **Username**: `admin`
- **Password**: `admin123`

*(For production deployments, change the password immediately via **Admin → Keamanan & Reset**, or set `INITIAL_ADMIN_PASSWORD` before the first container boot.)*

### Quick Start Workflow
1. Open the **Admin** page and sign in with your admin credentials.
2. Customize your **League Name, Venue, Logo, and Theme Color**.
3. Add your **Players** on `/players`.
4. Create a **Season**, then create a **Matchday** on `/matchdays`.
5. Check in attending players (`+1 pt`), use **Fair Pair Shuffle** to generate balanced doubles matches, and enter scores directly on the Matchday page — standings and stats update automatically.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Generate Prisma Client and build the production app |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push `prisma/schema.prisma` to the SQLite database |
| `npm run db:seed` | Seed the database with sample data (players, season, and matchdays) |
| `npm run db:reset` | Reset the database and re-run the sample seed |
