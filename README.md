<p align="center">
  <img src="public/devventory-logo-fill.png" alt="Devventory logo" width="120" />
</p>

<h1 align="center">Devventory</h1>

<p align="center">
  A local desktop workspace for developers to organize software projects, their apps, and the work around them.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-0071ce?style=flat-square" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-3ee6f4?style=flat-square" alt="macOS and Windows" />
  <img src="https://img.shields.io/badge/Electron-34-47848f?style=flat-square" alt="Electron 34" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT license" />
</p>

## Why Devventory?

Working on several projects means keeping track of more than source code.
A personal side project, a client website, and a production mobile app each have
their own repositories, tasks, deployment links, notes, and paid services.

That information often ends up scattered:

- Repositories live on GitHub, sometimes under different accounts.
- Tasks are tracked in one tool while bugs are buried in another.
- Client requirements and meeting notes are saved separately.
- Hosting dashboards, database links, and subscription costs are easy to lose.

Returning to a project after a few months can mean reconstructing its context
before you can start working again. Devventory was built to keep that context
together in one local workspace.

## What is Devventory?

Devventory is an open-source desktop application for organizing software projects.
It brings together **Projects, Apps, Tasks, Issues, Notes, and Services**, so you
can see what a project contains, what needs attention, and which services it uses.

A **Project** represents the overall product or client engagement. An **App** is
one component inside it, such as a web frontend, mobile app, or backend API.
Tasks, issues, and notes can belong to the whole project or to a particular app.

Write meeting notes first, then optionally use AI to extract tasks or issues and
review them before saving. Your workspace is stored locally in SQLite; the core
features require no Devventory account, server, subscription, or internet connection.

## How it works

1. Create a project and record its purpose, local folder, and useful links.
2. Add the apps that make up the project, each with its own repository and setup.
3. Keep work and documentation at the right scope: project-wide or app-specific.
4. Record the services the project depends on, including costs and renewal dates.
5. Use the dashboard or global search to return to the work that needs attention.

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

“Prepare the launch checklist” could be a project-wide task, while “Fix checkout
validation” could belong to the Web App. A shared database service can be linked
to multiple apps in the same project.

You can also keep general tasks, issues, notes, and services outside any project.
Global views let you browse these alongside project-specific items.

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

### Tasks

Track what needs to be done with a status, priority, and optional due date.
Tasks can belong to a project, an app, or the general workspace, and can be linked
to the note that provides their context.

Use the task board to move and reorder work between statuses, or filter tasks by
project. The goal is to open the workspace and see what to work on next.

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

For example, a note might include “add invoice downloads” and “the checkout page
fails on mobile.” Task extraction can identify the requested work; issue
extraction can identify the reported problem.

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
API key. Provider usage charges may apply; local editing and organization do not
require AI.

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

While the application is running, a background check can send system renewal
notifications. Delivered reminders are limited to once per service and renewal
date each day; cancelled services are excluded. Update the next renewal date
after renewing a subscription.

### Global workspace and search

Use the dashboard to review pending and overdue work, recent project activity,
upcoming renewals, and expense summaries across projects.

Press **Cmd+K** on macOS or **Ctrl+K** on Windows to open the command palette.
Search projects, tasks, notes, issues, services, and saved project links, or use
quick actions to create new items.

The interface includes Arabic and English language options, RTL/LTR layouts,
and light and dark themes. Settings also provides a JSON export of workspace
records and the location of the local database.

## Screenshots

<!-- Add screenshots here once they are committed to the repository.
Suggested views: project overview, app details, notes with AI extraction,
and services with renewal indicators. No screenshot assets are currently tracked. -->

## Architecture

Devventory uses a **feature-first, layered architecture**. Features such as tasks,
notes, and services have their own UI and main-process modules, with shared
TypeScript types and Zod validation schemas.

```text
React Renderer
      ↓
Renderer Repository
      ↓
Preload API
      ↓
Electron IPC
      ↓
Service Layer
      ↓
Repository Layer
      ↓
SQLite + Drizzle ORM
```

- **Renderer:** React views and components handle display and user interaction.
- **Renderer repositories:** Expose feature operations to the UI through the preload API.
- **Preload:** Uses Electron's context bridge to expose a limited API to the renderer.
- **IPC:** Receives requests in the main process, validates inputs, and returns results.
- **Services:** Coordinate business logic and operations across repositories.
- **Main repositories:** Read and write persistent data through Drizzle ORM.
- **SQLite:** Stores workspace records in a local database file.

Operating-system actions, such as opening folders, use a separate renderer system
gateway. An architecture verification script checks these dependency boundaries.

## Tech stack

| Area | Technology |
|---|---|
| Desktop runtime | Electron |
| Interface and language | React, TypeScript |
| Development and build | Vite, esbuild |
| Styling and UI components | Tailwind CSS, Radix UI |
| Rich text editing | Tiptap, lowlight for syntax highlighting |
| Local persistence | SQLite, better-sqlite3, Drizzle ORM |
| Forms and validation | React Hook Form, Zod |
| Optional AI | Direct HTTP calls to the configured provider APIs |
| Desktop packaging | electron-builder |

## Getting Started

### Prerequisites

- Node.js 20 or later and npm 10 or later.
- macOS or Windows for the configured desktop distribution targets.
- Git to clone the repository.

Installation downloads dependencies; the installed application's core workspace
features run offline.

### Install

```bash
git clone https://github.com/3liBawazeer/Devventory.git devventory
cd devventory
npm install
```

### Development

```bash
npm run dev
```

This builds the Electron main and preload scripts, starts Vite, and opens the
application. Renderer changes update through Vite; restart the development command
after changing main-process or preload code.

### Build

```bash
# Compile the application into dist/
npm run build

# Build and package for the current platform
npm run dist
```

Platform-specific packaging commands are also available:

```bash
npm run dist:mac
npm run dist:win
```

Packages are written to `release/`: DMG and ZIP for macOS, and NSIS installer and
portable builds for Windows.

### Developer checks

Run `npm run verify` for the architecture, workspace, general-item, and AI-profile
checks. For note-editor changes, run `npm run build` followed by
`npm run verify:notes` in a desktop session; it uses an isolated test workspace.

## Privacy and local storage

- **Local database:** Workspace records are stored in SQLite under the application's
  user-data directory. Settings can show the exact database path.
- **No Devventory account or hosted backend:** Core features work without signing
  in, deploying a server, or subscribing to a service.
- **No built-in analytics or telemetry:** The application does not include usage
  tracking or automatic reporting of workspace activity.
- **Optional external AI:** Extraction sends the note text and supplied instructions
  to the selected provider. Connection tests also contact that provider.
- **Local API-key storage:** Keys are saved locally. Electron's `safeStorage` encrypts
  them when available; the implementation falls back to plaintext storage when
  encryption is unavailable.

The core workspace does not require a network connection. AI requests and opening
external links or provider dashboards involve external services.

## Contributing

Devventory is open source. Bug reports, feature suggestions, and pull requests
are welcome through this repository's Issues and Pull Requests.

For bug reports, include your operating system, reproduction steps, and the
expected and actual behavior. For code changes, keep the existing feature and
layer boundaries, run the relevant checks, and describe how you verified the change.

## Author

**3li Bawazir** — [3libawazir.site](https://3libawazir.site)

## License

Devventory is licensed under MIT, as declared in `package.json`.

Copyright © 2024 3li Bawazir.
