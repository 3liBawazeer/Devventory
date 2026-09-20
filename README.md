<p align="center">
  <img src="public/devventory-logo-fill.png" alt="Devventory Logo" width="120" style="border-radius: 24px;" />
</p>

<h1 align="center">Devventory</h1>

<p align="center">
  <strong>The unified developer workspace — manage every project, task, note, issue, and cloud cost in one fast local app.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-0071ce?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-3ee6f4?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/electron-34-47848f?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/react-18-61dafb?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/typescript-5.7-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License" />
</p>

---

## What is Devventory?

Devventory is a **desktop application** built for developers who want a single, offline-first workspace to track all of their software projects. Instead of juggling separate tools for task management, note-taking, issue tracking, and subscription management, Devventory brings everything into one app — without any internet connection or external account required.

> All your data stays on your machine in a local SQLite database. No servers, no accounts, no limits.

---

## ✨ Key Features

### 📁 Project Management
- Add and organise all your development projects in one place
- Attach **Git repo URLs** (frontend & backend), live deployment URLs, and local folder paths
- Record your full **tech stack** per project (languages, frameworks, tools)
- **One-click launch** into VS Code, Xcode, WebStorm, Android Studio, or the Terminal directly from the project card

### ✅ Task Tracking
- Create tasks with priorities, due dates, labels, and status (To-do / In-progress / Done)
- Quick-create a new task from anywhere in the app by pressing `N`
- Filter and search across all tasks globally

### 📝 Smart Notes & Rich Editor
- Powered by **Tiptap** — a fully featured rich-text editor
- Supports **code blocks with syntax highlighting** (via lowlight), tables, images, links, highlights, task lists, and more
- **AI-powered task extraction** — paste your meeting notes and let the AI turn them into a structured task list automatically
- Link text anchors in notes directly to tasks

### 🐛 Issue Tracker
- Log technical bugs and issues per project
- Assign severity levels and track resolution status

### ☁️ Services & Cost Monitor
- Track all your cloud subscriptions and API services (AWS, Vercel, OpenAI, etc.)
- Monitor monthly/annual costs per project to keep your budget in check

### 🔍 Global Command Palette
- Press `⌘ K` (or `Ctrl K` on Windows) to open a fast search across all projects, tasks, notes, and issues
- Navigate to any section instantly without touching the mouse

### 🤖 AI Integration
- Bring your own **Anthropic API key** to enable AI features inside the note editor
- AI task extraction converts unstructured notes into a clean, actionable task list

### 💾 Backup & Export
- View the exact path of your local SQLite database at any time
- Export all your data as a **structured JSON backup** with one click

### 🌐 Bilingual (Arabic / English)
- Full UI localisation in **Arabic (RTL)** and **English (LTR)**
- Language switch is instant — no restart required

### 🎨 Dark & Light Themes
- Polished dark mode (default) and light mode
- Toggle with `⌘ D` or `T` from anywhere

---

## ⌨️ Keyboard Shortcuts

### Navigation & Command Palette

| Shortcut (Mac) | Shortcut (Win) | Action |
|:---:|:---:|---|
| `⌘ K` | `Ctrl K` | Open global search / Command Palette |
| `⌘ 1` | `Ctrl 1` | Go to Dashboard |
| `⌘ 2` | `Ctrl 2` | Go to Projects |
| `⌘ ,` | `Ctrl ,` | Open Settings |
| `⌘ D` | `Ctrl D` | Toggle Dark / Light theme |
| `Esc` | `Esc` | Close modals and popovers |

### Quick Creation (outside input fields)

| Key | Action |
|:---:|---|
| `N` | Create a new task instantly |
| `Shift N` | Create a new note and open the editor |
| `Shift P` | Create a new project |
| `Shift I` | Report a new technical issue |
| `Shift S` | Add a new service / subscription |
| `T` | Quick toggle theme |

### Note Editor

| Shortcut (Mac) | Shortcut (Win) | Action |
|:---:|:---:|---|
| `⌘ S` | `Ctrl S` | Save note |
| `⌘ B` | `Ctrl B` | Bold |
| `⌘ I` | `Ctrl I` | Italic |
| `⌘ U` | `Ctrl U` | Underline |
| `⌘ Z` | `Ctrl Z` | Undo |
| `⌘ ⇧ Z` | `Ctrl Y` | Redo |

---

## 🏗️ Architecture

Devventory follows a **feature-first, layered architecture** with strict dependency boundaries enforced by a verification script.

```
Renderer (View / Component)
    └─▶ Feature Repository (renderer)
            └─▶ Preload API (contextBridge)
                    └─▶ IPC Handler
                            └─▶ Service (business logic)
                                    └─▶ Repository (persistence)
                                            └─▶ SQLite (via Drizzle ORM)
```

**Main process** — each feature lives under `src/main/features/<feature>/`:

| File | Responsibility |
|---|---|
| `*.ipc.ts` | Transport validation & IPC response mapping |
| `*.service.ts` | Business logic & cross-repository orchestration |
| `*.repository.ts` | Persistence queries (Drizzle + SQLite) |

**Renderer** — each UI feature lives under `src/renderer/features/<feature>/`:

| Layer | Responsibility |
|---|---|
| Views & components | Presentation only |
| `data/*.repository.ts` | Only layer allowed to call the preload API |
| `components/common` | Shared UI primitives |
| `core/system.gateway.ts` | OS operations (open file, open URL, etc.) |

**Shared contracts** — types and Zod schemas used across the IPC boundary live under `src/shared/`.

Run the architecture linter any time:
```bash
npm run verify:architecture
```

---

## 🗂️ Project Structure

```
devventory/
├── public/                         # Static assets & app icons
│   ├── icon.png                    # App icon (1024×1024)
│   ├── icon.icns                   # macOS icon bundle
│   ├── icon.ico                    # Windows icon
│   ├── devventory-logo-fill.png    # Full-colour logo (source)
│   └── devventory-logo-outline.png # Monochrome logo (in-app use)
│
├── src/
│   ├── main/                       # Electron main process
│   │   ├── database/               # Drizzle schema & migrations
│   │   ├── features/               # Backend features (ipc / service / repo)
│   │   │   ├── projects/
│   │   │   ├── tasks/
│   │   │   ├── notes/
│   │   │   ├── issues/
│   │   │   ├── services/
│   │   │   ├── ai/
│   │   │   └── backup/
│   │   └── ipc/                    # IPC composition root
│   │
│   ├── preload/                    # contextBridge (preload.ts)
│   │
│   ├── renderer/                   # React frontend (Vite)
│   │   ├── assets/                 # In-app images
│   │   ├── components/             # Shared UI components & layout
│   │   ├── features/               # UI features (views / repos)
│   │   │   ├── dashboard/
│   │   │   ├── projects/
│   │   │   ├── tasks/
│   │   │   ├── notes/
│   │   │   ├── issues/
│   │   │   ├── services/
│   │   │   ├── search/
│   │   │   ├── apps/
│   │   │   └── settings/
│   │   └── lib/                    # i18n, utils, hooks
│   │
│   └── shared/                     # Cross-boundary types & constants
│       ├── constants/app.ts        # APP_VERSION, APP_NAME (from package.json)
│       └── features/               # Shared Zod schemas & types
│
├── scripts/                        # Dev & verification scripts
├── drizzle.config.ts
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

---

## 🔧 Tech Stack

| Category | Technology |
|---|---|
| **Runtime** | [Electron 34](https://www.electronjs.org/) |
| **Frontend** | [React 18](https://react.dev/) + [TypeScript 5.7](https://www.typescriptlang.org/) |
| **Bundler** | [Vite 6](https://vitejs.dev/) |
| **Styling** | [Tailwind CSS 3](https://tailwindcss.com/) |
| **UI Components** | [Radix UI](https://www.radix-ui.com/) (Dialog, Select, Tabs, Tooltip…) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Rich Text Editor** | [Tiptap 3](https://tiptap.dev/) with extensions (code blocks, tables, images, highlights, links…) |
| **Syntax Highlighting** | [lowlight](https://github.com/wooorm/lowlight) |
| **Database** | [SQLite](https://www.sqlite.org/) via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) |
| **ORM** | [Drizzle ORM](https://orm.drizzle.team/) |
| **Forms & Validation** | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| **Command Palette** | [cmdk](https://cmdk.paco.me/) |
| **AI** | Anthropic Claude (bring-your-own-key) |
| **Packaging** | [electron-builder](https://www.electron.build/) → DMG / NSIS |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10
- macOS or Windows

### Install & Run

```bash
# Clone the repository
git clone https://github.com/3liBawazeer/devventory.git
cd devventory

# Install dependencies (also rebuilds native modules)
npm install

# Start the development server (Vite + Electron hot-reload)
npm run dev
```

### Build & Package

```bash
# Build for the current platform
npm run dist

# macOS only (DMG + ZIP)
npm run dist:mac

# Windows only (NSIS installer + portable)
npm run dist:win
```

The packaged output lands in the `release/` folder.

### Database Migrations

```bash
# Generate a new migration after schema changes
npm run db:generate

# Apply pending migrations
npm run db:migrate
```

### Verification

```bash
# Run all verification checks (architecture + workspace + general)
npm run verify

# Individual checks
npm run verify:architecture   # Dependency boundary linter
npm run verify:workspace      # Workspace field validation
npm run verify:general        # General items check
```

---

## ⚙️ Version Management

The application version is defined **once** in `package.json`:

```json
{
  "version": "2.0.0"
}
```

It is then read by `src/shared/constants/app.ts` and propagated automatically everywhere in the app (About page, backup metadata, etc.):

```ts
// src/shared/constants/app.ts
import packageJson from '../../../package.json';

export const APP_VERSION: string = packageJson.version;
export const APP_NAME: string    = packageJson.productName || packageJson.name;
```

To release a new version, update the `version` field in `package.json` only — the rest updates automatically.

---

## 📦 Distribution Targets

| Platform | Format | Config |
|---|---|---|
| macOS | `.dmg` + `.zip` | `public/icon.icns` |
| Windows | NSIS installer + portable | `public/icon.ico` |

App ID: `com.devventory.app`

---

## 🔒 Privacy

- **100% offline** — no analytics, no telemetry, no data leaves your machine
- Your SQLite database is stored in the system app-data directory
- AI features are opt-in and require you to supply your own API key; keys are stored locally only

---

## 👤 Author

**3li Bawazir** — [3libawazir.site](https://3libawazir.site)

---

## 📄 License

[MIT](LICENSE) © 2024 3li Bawazir
