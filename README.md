# Devventory (مشاريعي)

Monorepo containing both the **Desktop (Electron + SQLite)** and **Web / PWA (Next.js + PostgreSQL + Drizzle ORM)** editions of **Devventory**.

## Repository Structure

```text
├── desktop/    # Electron + React + Vite + Drizzle ORM (SQLite) desktop application
├── web/        # Next.js 16 + Drizzle ORM (PostgreSQL) + PWA web application
└── releases/   # Local build installers (published via GitHub Releases)
```

## Downloads (Windows & macOS)

Desktop installers (`Devventory Setup 2.0.0.exe`, `Devventory 2.0.0.exe`, `Devventory-2.0.0.dmg`, `Devventory-2.0.0-mac.zip`) are published in **[GitHub Releases](https://github.com/3liBawazeer/Devventory/releases)**.

## Quick Start

### Web / PWA (`web/`)
```bash
cd web
cp .env.example .env
npm install --legacy-peer-deps
npm run db:push
npm run dev
```

### Desktop (`desktop/`)
```bash
cd desktop
npm install
npm run dev
```
