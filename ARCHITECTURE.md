# Architecture

The codebase follows a feature-first structure with clean dependency boundaries.

## Dependency flow

```text
Renderer view/component -> renderer feature repository -> preload API -> IPC
IPC -> application service -> repository -> SQLite / external infrastructure
```

Dependencies point inward. UI and IPC files contain transport and presentation logic only; business orchestration lives in services, and persistence is isolated in repositories.

## Main process

Each backend feature lives under `src/main/features/<feature>`:

- `*.ipc.ts`: validates transport input and maps success/errors to IPC responses.
- `*.service.ts`: implements use cases and cross-repository orchestration.
- `*.repository.ts`: owns persistence and database queries.

Database bootstrap and Drizzle schemas remain under `src/main/database` because they are shared infrastructure used by several features. `src/main/ipc/index.ts` is the composition root that registers feature endpoints.

## Renderer

Each UI feature lives under `src/renderer/features/<feature>`:

- Views and `components/` contain presentation code.
- `data/*.repository.ts` is the only feature layer allowed to call the preload API.
- Cross-feature UI primitives remain under `src/renderer/components/common`.
- Operating-system operations go through `src/renderer/core/system.gateway.ts`.

## Shared contracts

Types and Zod schemas shared across Electron boundaries live under `src/shared/features/<feature>`. Transport-only contracts live under `src/shared/core`.

## Enforcement

Run `npm run verify:architecture` to check that renderer presentation does not call `window.api` directly and that backend dependencies follow `IPC -> service -> repository`.
