<p align="center">
  <img src="desktop/public/devventory-logo-fill.png" alt="Devventory logo" width="120" />
</p>

<h1 align="center">Devventory (مشاريعي)</h1>

<p align="center">
  A unified workspace for developers to organize software projects, their apps, tasks, notes, issues, services, and quick daily notes — available as both a <strong>Local Desktop App (Electron + SQLite)</strong> and a <strong>Cloud Web / PWA App (Next.js + PostgreSQL)</strong>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-0071ce?style=flat-square" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/Desktop-Electron%2034%20(macOS%20%7C%20Windows)-47848f?style=flat-square" alt="Electron 34" />
  <img src="https://img.shields.io/badge/Web%20%2F%20PWA-Next.js%2016%20%2B%20PostgreSQL-000000?style=flat-square" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/ORM-Drizzle%20ORM-c5f74f?style=flat-square" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT license" />
</p>

---

## Why Devventory?

Working on several projects means keeping track of more than source code. A personal side project, a client website, and a production mobile app each have their own repositories, tasks, deployment links, notes, and paid services.

That information often ends up scattered across GitHub accounts, random task lists, WhatsApp self-messages, and buried hosting dashboards. Returning to a project after a few months shouldn't mean reconstructing its history from scratch.

**Devventory** gives every project its own organized **Apps, Tasks, Issues, Notes, and Services**, alongside a **Quick Notes** stream (like a personal WhatsApp feed) where you can jot down fast thoughts, link them to a specific project or app, prioritize/reorder them, and jump straight into the work.

---

## Monorepo Structure

```text
├── desktop/    # Electron 34 + React + Vite + Drizzle ORM (SQLite) desktop application
├── web/        # Next.js 16 + Drizzle ORM (PostgreSQL) + PWA web application
└── releases/   # Local build installers (published via GitHub Releases)
```

---

## Core Concepts & Features

```text
Project
├── Apps (Web, Mobile, Backend API, Admin, Desktop, Package)
│   ├── Tasks
│   ├── Issues
│   └── Notes
├── Quick Notes (WhatsApp-style stream linked to Projects/Apps, with priority & manual order)
├── Services (Hosting, Domains, APIs, Cost & Renewal tracking)
└── JSON Backup & Restore (Portable between Desktop and Web)
```

- **Projects & Apps:** Keep project status, priority, client/billing info, local folder paths, and per-app repository/live/dev URLs clearly separated.
- **Quick Notes (المفكرة السريعة):** Capture fast notes in one place, link any note to a Project or specific App, set priority (`urgent`, `high`, `medium`, `low`), reorder manually, convert to a Task, or click to jump directly into the project's tasks.
- **Tasks, Issues & Rich Notes:** Kanban/list tasks, bug tracking with severity/resolution, and a rich Tiptap note editor with optional AI extraction for tasks and issues.
- **Services & Renewals:** Track monthly/yearly subscriptions and upcoming renewal alerts.
- **Seamless JSON Backup & Migration:** Export your entire workspace as `.json` from **Settings → Backup** in either edition and import (`merge` or `replace`) into the other.

---

## Web / PWA Edition (`web/`)

Built with **Next.js 16 (App Router)**, **Drizzle ORM (PostgreSQL)**, **Tailwind CSS**, cookie-based authentication, and **PWA** support.

### 1. Run Locally

```bash
cd web
cp .env.example .env
```

Update `.env` with your PostgreSQL connection string and auth settings:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/masharee3y
AUTH_SECRET=replace-with-a-long-random-secret-32-chars-min
INITIAL_ADMIN_EMAIL=admin@masharee3y.local
INITIAL_ADMIN_PASSWORD=your-strong-password
INITIAL_ADMIN_NAME=المسؤول
```

Install dependencies, push the schema, and start the dev server:

```bash
npm install --legacy-peer-deps
npm run db:push
npm run dev
```

Open `http://localhost:3000` and sign in with your `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (the initial admin account is auto-created on first login if the `users` table is empty).

### 2. Deploy to Vercel + Supabase (PostgreSQL)

1. **Create a PostgreSQL Database on Supabase:**
   - Create a new project in [Supabase](https://supabase.com/).
   - Go to **Project Settings → Database → Connection string (URI)** and copy the PostgreSQL URI (use the **Transaction / Session pooler** URI for serverless environments like Vercel).

2. **Push the Drizzle Schema to Supabase:**
   From your local `web/` folder, run `db:push` pointing to your Supabase `DATABASE_URL`:
   ```bash
   cd web
   DATABASE_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres" npm run db:push
   ```

3. **Deploy on Vercel:**
   - Import this repository in [Vercel](https://vercel.com/).
   - Set **Root Directory** to `web`.
   - Set **Install Command** to `npm install --legacy-peer-deps`.
   - Add the Environment Variables in Vercel:
     - `DATABASE_URL` → your Supabase PostgreSQL URI
     - `AUTH_SECRET` → a secure random string (32+ characters)
     - `INITIAL_ADMIN_EMAIL` → your login email
     - `INITIAL_ADMIN_PASSWORD` → your login password
     - `INITIAL_ADMIN_NAME` → your display name
   - Click **Deploy**. Once live, sign in at `/login` and optionally import your `.json` backup from **Settings → Backup**.

---

## Desktop Edition (`desktop/`)

Built with **Electron 34**, **React**, **Vite**, and **Drizzle ORM (`better-sqlite3`)** — 100% local-first with zero internet required.

### 1. Download Pre-built Installers

Ready-to-use installers (`Devventory Setup 2.0.0.exe`, `Devventory 2.0.0.exe`, `Devventory-2.0.0.dmg`, `Devventory-2.0.0-mac.zip`) are published in **[GitHub Releases](https://github.com/3liBawazeer/Devventory/releases)**.

### 2. Run Locally (Development)

```bash
cd desktop
npm install
npm run dev
```

### 3. Build Desktop Installers

```bash
cd desktop

# Build for current OS
npm run dist

# Build macOS (.dmg & .zip)
npm run dist:mac

# Build Windows 64-bit (.exe NSIS installer & Portable)
npm run dist:win
```

Generated installers will appear in `desktop/release/`.

---

## Migrating Data Between Desktop & Web

1. In **Desktop**, open **Settings → Backup** and click **Export JSON**.
2. In **Web**, open **Settings → Backup**, choose **Merge** or **Replace**, and upload the exported `.json` file.
3. All Projects, Apps, Tasks, Notes, Quick Notes, Issues, and Services will be imported with their relationships preserved.
