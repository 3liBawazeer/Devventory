<p align="center">
  <img src="desktop/public/devventory-logo-fill.png" alt="Devventory logo" width="120" />
</p>

<h1 align="center">Devventory</h1>

<p align="center">
  A workspace for developers to organize software projects, their apps, and the work around them — available as a <strong>Local Desktop App (Electron + SQLite)</strong> and a <strong>Cloud Web / PWA App (Next.js + PostgreSQL)</strong>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.2.1-0071ce?style=flat-square" alt="Version 2.2.1" />
  <img src="https://img.shields.io/badge/Desktop-Electron%2034%20(macOS%20%7C%20Windows)-47848f?style=flat-square" alt="Electron 34" />
  <img src="https://img.shields.io/badge/Web%20%2F%20PWA-Next.js%2016%20%2B%20PostgreSQL-000000?style=flat-square" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/ORM-Drizzle%20ORM-c5f74f?style=flat-square" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT license" />
</p>

---

## Why Devventory?

Working on several projects means keeping track of more than source code.
A personal side project, a client website, and a production mobile app each have
their own repositories, tasks, deployment links, notes, and paid services.

That information often ends up scattered:

- Repositories live on GitHub, sometimes under different accounts.
- Tasks are tracked in one tool while bugs are buried in another.
- Quick reminders and ideas end up lost in self-chat messages on WhatsApp.
- Client requirements and meeting notes are saved separately.
- Hosting dashboards, database links, and subscription costs are easy to lose.

Another problem came from keeping tasks, notes, and bugs for several projects in
one notebook. As the pages filled up, it became harder to remember which project
a note belonged to, find an unfinished task, or distinguish one project's problems
from another's. Switching projects meant searching through mixed pages again.

Devventory gives each project its own organized tasks, issues, and notes, with
further separation by app when needed. Open a project to find its work and context
together, clearly separated from your other projects.

Returning to a project after a few months should not mean reconstructing its
history from scattered links and notebook pages. That is the problem Devventory
was built to solve.

---

## What is Devventory?

Devventory is an open-source workspace for organizing software projects.
It brings together **Projects, Apps, Tasks, Issues, Notes, Quick Notes, and Services**,
so you can see what a project contains, what needs attention, and which services it uses.

A **Project** represents the overall product or client engagement. An **App** is
one component inside it, such as a web frontend, mobile app, or backend API.
Tasks, issues, notes, and quick notes can belong to the whole project or to a particular app.

Write meeting notes first, then optionally use AI to extract tasks or issues and
review them before saving. Run it **100% locally offline** with the Desktop edition
(SQLite), or host it on your own server / cloud with the **Web & PWA edition**
(Next.js + PostgreSQL) and install it on your phone, tablet, or computer.

---

## Monorepo Structure

```text
├── desktop/    # Electron 34 + React + Vite + Drizzle ORM (SQLite) desktop application
├── web/        # Next.js 16 + Drizzle ORM (PostgreSQL) + PWA web application
└── releases/   # Local build installers (published via GitHub Releases)
```

---

## How it works

1. Create a project and record its purpose, local folder, and useful links.
2. Add the apps that make up the project, each with its own repository and setup.
3. Capture fast daily thoughts in **Quick Notes** and link them directly to a project or app.
4. Keep work and documentation at the right scope: project-wide or app-specific.
5. Record the services the project depends on, including costs and renewal dates.
6. Use the dashboard or global search (`Cmd+K` / `Ctrl+K`) to return to the work that needs attention.

### Project structure

```text
Project
├── Apps
│   ├── Web
│   ├── Mobile
│   ├── Backend
│   └── Desktop (using the Other app type)
├── Tasks
├── Issues
├── Notes
├── Quick Notes
└── Services
```

Each app can have its own work and documentation:

```text
App
├── Tasks
├── Issues
└── Notes
```

For example, an e-commerce project might contain:

```text
E-commerce Project
├── Web App
├── Mobile App
├── Backend API
└── Admin Dashboard
```

"Prepare the launch checklist" could be a project-wide task, while "Fix checkout
validation" could belong to the Web App. A shared database service can be linked
to multiple apps in the same project.

You can also keep general tasks, issues, notes, quick notes, and services outside
any project. Global views let you browse these alongside project-specific items.

---

## Core features

### Projects

Keep the context needed to understand and resume a project: its name, description,
status, priority, technology stack, local folder, and deployment or documentation
links. For client work, you can also record contact details, delivery dates, and
agreed and paid amounts.

Personal projects can use the same workspace without filling in client details.
Repository URLs are recorded on the individual apps, keeping each codebase close
to its development and production information.

### Apps

Group the components of a product under one project. App types include Web,
Mobile, Backend, Admin, Package, and Other; desktop components can use Other.

Each app can store its repository URL, local folder, development and live URLs,
run command, technology stack, and branch names. Open linked folders in supported
editors or a terminal, and view the tasks, issues, notes, and services associated
with that app.

### Quick Notes

A fast, WhatsApp-style stream for capturing fleeting ideas, bug reminders, or
pending adjustments in one place without creating heavy documents:

- Link each quick note to a **Project** or a specific **App** inside it (or keep it general).
- Set priority (`Urgent`, `High`, `Medium`, `Low`), pin important points, or reorder items manually.
- Click a linked project/app pill to jump straight into that project/app's tasks.
- Convert any quick note into a tracked **Task** with one click.

### Tasks

Track what needs to be done with a status, priority, and optional due date.
Tasks can belong to a project, an app, or the general workspace, and can be linked
to the note that provides their context.

Use the task board to move and reorder work between statuses, or filter tasks by
project and app. Each project keeps its own task list alongside its notes and
issues, so a client website's to-dos stay separate from a mobile app's backlog.

### Issues

Record bugs, unexpected behavior, and technical problems with a status, priority,
and severity. Keep each issue with its project or app and link a relevant note
when more background is needed.

A **task** describes work to perform, such as adding an export button.
An **issue** describes a problem to resolve, such as an export that produces an
empty file.

### Notes

Notes provide space for client requirements, meeting records, feature analysis,
technical decisions, research, ideas, and troubleshooting steps.

The Tiptap rich text editor supports:

- Code blocks with syntax highlighting.
- Tables and resizable columns.
- Images and links.
- Highlights and text formatting.
- Task lists.
- Left-to-right and right-to-left writing.

Keep notes at the project or app level, or save them in the general workspace.
Related tasks and issues can retain a link back to the original note.

### AI inside notes

During a client meeting, you can write one note without stopping to create a task
for every request or an issue for every reported bug. Afterward, choose task or
issue extraction to turn that note into items you can act on.

```text
Unstructured meeting note
           ↓
AI extraction: tasks or issues
           ↓
Review, edit, and remove suggestions
           ↓
Save items linked to the source note
```

The workflow keeps you in control:

1. Save an AI profile in Settings with a provider, model, and your API key.
2. Open a note and choose whether to extract tasks or issues.
3. Select a saved profile and optionally add instructions for the extraction.
4. Review the results, edit titles and priorities, and remove unwanted items.
5. Confirm to save the items with their source note and its project/app scope.

The settings interface offers OpenAI, Anthropic Claude, Google Gemini, DeepSeek,
and OpenRouter. You can save multiple profiles and choose one for each extraction.

AI is optional. Using a hosted provider sends the note text and any additional
instructions to that provider and requires an internet connection and your own
API key. Local editing and organization do not require AI.

### Services and subscriptions

Record the infrastructure and subscriptions a project relies on: database,
frontend or backend hosting, cloud storage, API services, AI APIs, domains, and
other dependencies.

```text
Project services
├── PostgreSQL database hosting
├── Vercel
├── Cloudflare
├── Image storage
└── AI API
```

Store provider and account information, the plan, cost, currency, dashboard URL,
notes, and the next renewal date. A service can cover a whole project or be shared
by several apps within it.

Billing options include daily, monthly, yearly, other, one-time, and free plans.
Expense summaries provide monthly and annual estimates for supported recurring
cycles. Services due within 15 days or overdue are highlighted with badges and
can be filtered in the services list.

### Global workspace, search, and mobile experience

Use the dashboard to review pending and overdue work, recent project activity,
upcoming renewals, and expense summaries across projects.

Press **Cmd+K** on macOS or **Ctrl+K** on Windows to open the command palette.
Search projects, tasks, notes, issues, services, and saved project links, or use
quick actions to create new items.

The interface includes Arabic and English language options, RTL/LTR layouts,
and light and dark themes. In the **Web / PWA** edition, screens adapt into a
mobile app layout on phones and tablets with a bottom navigation bar, slide-over
drawers, bottom-sheet filters, and touch-friendly cards.

---

## Screenshots

The screenshots below show the Arabic interface in dark mode and an English
project workspace in light mode. Click an image to view it at full size.

| Workspace and workflow | Detail |
|---|---|
| **Workspace overview**<br>![Dashboard with project summaries, pending work, renewals, and recent activity](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A0.%D9%A1%D9%A2%C2%A0%D8%B5.png) | **Projects**<br>![Project list with status, priority, and folder links](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A0.%D9%A2%D9%A8%C2%A0%D8%B5.png) |
| **Project workspace in light mode**<br>![English project workspace with apps, tasks, services, issues, notes, and activity](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A8.%D9%A4%D9%A2%C2%A0%D8%B5.png) | **Tasks by project**<br>![Task list filtered by project, with app and source-note context](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A1.%D9%A4%D9%A1%C2%A0%D8%B5.png) |
| **Task board**<br>![Tasks organized into status columns](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A2.%D9%A0%D9%A8%C2%A0%D8%B5.png) | **Work in progress**<br>![Task board with a task in the in-progress column](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A2.%D9%A3%D9%A0%C2%A0%D8%B5.png) |
| **Rich text notes**<br>![Note editor with formatted text, code blocks, and a linked-task panel](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A3.%D9%A1%D9%A9%C2%A0%D8%B5.png) | **Images in notes**<br>![Note editor with an embedded image and image sizing controls](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A4.%D9%A3%D9%A5%C2%A0%D8%B5.png) |
| **Create work from selected text**<br>![Selected note text with actions to create a related task or issue](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A4.%D9%A5%D9%A3%C2%A0%D8%B5.png) | **Tasks linked to notes**<br>![A note with a linked task and highlighted source text](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A5.%D9%A0%D9%A4%C2%A0%D8%B5.png) |
| **AI extraction setup**<br>![Task extraction dialog with a saved AI profile and optional instructions](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A3.%D9%A2%D9%A5%C2%A0%D8%B5.png) | **Review AI suggestions**<br>![Extracted tasks with editable priorities and confirmation before saving](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A3.%D9%A4%D9%A7%C2%A0%D8%B5.png) |
| **Saved AI profiles**<br>![Settings showing multiple saved provider and model profiles](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A5.%D9%A2%D9%A4%C2%A0%D8%B5.png) | **Add an AI profile**<br>![AI profile form for provider, model, API key, and connection testing](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A5.%D9%A3%D9%A2%C2%A0%D8%B5.png) |
| **Service details**<br>![New service form with billing cycle, cost, and next renewal date](desktop/devventory%20images%20/%E2%80%8F%D9%84%D9%82%D8%B7%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D8%B4%D8%A9%20%D9%A2%D9%A0%D9%A2%D9%A6-%D9%A1%D9%A0-%D9%A0%D9%A1%20%D9%81%D9%8A%20%D9%A1%D9%A1.%D9%A4%D9%A2.%D9%A3%D9%A9%C2%A0%D8%B5.png) | Record each service's plan, cost, and next renewal date alongside its project context. |

---

## Web / PWA Edition (`web/`)

The Web edition brings the entire Devventory workspace to any browser using **Next.js 16 (App Router)**, **PostgreSQL**, **Drizzle ORM**, cookie-based authentication, and **PWA** support.

### Installable as a PWA (Desktop, Android & iOS)

Because `web/` ships with a Web App Manifest (`/manifest.webmanifest`) and a Service Worker (`/sw.js`), you can install Devventory as a standalone app with its own icon and full-screen window:

- **Desktop (Chrome / Edge):** Click the **Install** button in the top header (or the install icon in the browser's address bar).
- **Android (Chrome / Edge):** Tap the browser menu (`⋮`) → **Install app** (or tap **Install** inside the mobile **More** sheet).
- **iPhone & iPad (iOS Safari):** Open the site in **Safari** → tap the **Share** button (`↑`) → choose **Add to Home Screen** (*إضافة إلى الشاشة الرئيسية*).

### 1. Run Locally (`web/`)

```bash
cd web
cp .env.example .env
```

Edit `web/.env` with your PostgreSQL connection string and initial admin credentials:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/devventory
AUTH_SECRET=replace-with-a-long-random-secret-32-chars-min
INITIAL_ADMIN_EMAIL=admin@devventory.local
INITIAL_ADMIN_PASSWORD=your-strong-password
INITIAL_ADMIN_NAME=Admin
```

Install dependencies, push the Drizzle schema, seed the admin account, and start the dev server:

```bash
npm install --legacy-peer-deps
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000` and sign in at `/login`.

### 2. Build for Production (`web/`)

```bash
cd web
npm run build
npm run start
```

### 3. Deploy to Vercel + Supabase (PostgreSQL)

1. **Create a PostgreSQL Database on Supabase:**
   - Create a new project in [Supabase](https://supabase.com/).
   - Go to **Project Settings → Database → Connection string (URI)** and copy the **Transaction / Session pooler** PostgreSQL URI (recommended for serverless deployments like Vercel).

2. **Push the Schema & Seed Your Admin User:**
   From your local `web/` folder (with `DATABASE_URL` in `.env` pointing to your Supabase URI):
   ```bash
   cd web
   npm run db:push
   npm run db:seed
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
   - Click **Deploy**. Once live, sign in at `/login` and optionally import a `.json` backup from **Settings → Backup**.

---

## Desktop Edition (`desktop/`)

The Desktop edition is built with **Electron 34**, **React**, **Vite**, and **Drizzle ORM (`better-sqlite3`)** — 100% local-first with zero internet required.

### Download Pre-built Installers

Ready-to-use installers for **Windows (64-bit `.exe` installer & portable)** and **macOS (`.dmg` & `.zip`)** are published in **[GitHub Releases](https://github.com/3liBawazeer/Devventory/releases)**.

### Prerequisites

- Node.js 20 or later and npm 10 or later.
- macOS or Windows for the configured desktop distribution targets.
- Git to clone the repository.

### 1. Run Locally (Development)

```bash
git clone https://github.com/3liBawazeer/Devventory.git devventory
cd devventory/desktop
npm install
npm run dev
```

This builds the Electron main and preload scripts, starts Vite, and opens the application. Renderer changes update through Vite; restart the development command after changing main-process or preload code.

### 2. Build Desktop Installers

```bash
cd desktop

# Compile main, preload, and renderer into dist/
npm run build

# Build and package for the current OS
npm run dist

# Build macOS (.dmg & .zip)
npm run dist:mac

# Build Windows 64-bit (.exe NSIS installer & Portable)
npm run dist:win
```

Generated installers are written to `desktop/release/` (and mirrored in `releases/`).

### 3. Developer Checks

```bash
cd desktop
npm run verify
```

Runs the architecture boundary, workspace, general-item, and AI-profile checks. For note-editor changes, run `npm run build` followed by `npm run verify:notes`.

---

## Architecture & Tech Stack

Devventory uses a **feature-first, layered architecture** across both editions. Features such as projects, tasks, notes, quick notes, issues, and services have their own UI and server/main-process modules, sharing TypeScript types and Zod validation schemas.

### Desktop Data Flow

```text
React Renderer → Renderer Repository → Preload API → Electron IPC → Service Layer → Repository Layer → SQLite + Drizzle ORM
```

### Web Data Flow

```text
React Client → Client Repository → Next.js App Router API (/api/*) → Auth Guard & Services → Repository Layer → PostgreSQL + Drizzle ORM
```

| Area | Desktop (`desktop/`) | Web / PWA (`web/`) |
|---|---|---|
| Runtime / Framework | Electron 34 + Vite + esbuild | Next.js 16 (App Router) |
| UI & Language | React, TypeScript | React 19, TypeScript |
| Styling & Components | Tailwind CSS, Radix UI | Tailwind CSS 4, Radix UI |
| Rich Text Editing | Tiptap, lowlight | Tiptap, lowlight |
| Database & ORM | SQLite (`better-sqlite3`), Drizzle ORM | PostgreSQL (`pg`), Drizzle ORM |
| Forms & Validation | React Hook Form, Zod | React Hook Form, Zod |
| Authentication | Local single-user (offline) | Cookie session auth + `scrypt` password hashing |
| Distribution | DMG/ZIP (macOS), EXE (Windows x64) | Web + Installable PWA (Desktop, Android, iOS) |

---

## Backup & Migration (Desktop ↔ Web)

Both editions share a compatible JSON backup format covering Projects, Apps, Tasks, Notes, Quick Notes, Issues, Services, and Activities:

1. In **Desktop** (or **Web**), open **Settings → Backup** and click **Export JSON**.
2. In **Web**, open **Settings → Backup**, select **Merge** or **Replace**, and upload the `.json` file.
3. All items and their project/app relationships are restored automatically.

---

## Privacy and Security

- **Desktop local storage:** Workspace records are stored in SQLite under your OS user-data directory. Core features require no account, server, or internet connection. AI keys use Electron's `safeStorage` when available.
- **Web self-hosted storage:** Protected behind login middleware and session cookies signed with `AUTH_SECRET`. Stored AI API keys are encrypted at rest on the server.
- **No built-in analytics or telemetry:** Neither edition includes usage tracking or third-party telemetry.
- **Optional external AI:** Extraction only sends note text and instructions to the AI provider you explicitly configure.

---

## Contributing

Devventory is open source. Bug reports, feature suggestions, and pull requests are welcome through this repository's Issues and Pull Requests.

For bug reports, include your operating system (or browser/device for Web/PWA), reproduction steps, and expected vs. actual behavior. For code changes, keep the existing feature and layer boundaries and run the relevant checks before submitting.

## Author

**3li Bawazir** — [3libawazir.site](https://3libawazir.site)

## License

Devventory is licensed under MIT.

Copyright © 2026 3li Bawazir.
