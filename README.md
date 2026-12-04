<div align="center">
    <h1>Spoolbox</h1>
    <img src="https://img.shields.io/badge/Svelte-%23f1413d.svg?logo=svelte&logoColor=white&style=for-the-badge"/>
    <img src="https://img.shields.io/badge/Bun-000000.svg?logo=bun&logoColor=white&style=for-the-badge"/>
    <img src="https://img.shields.io/badge/SQLite-003B57.svg?logo=sqlite&logoColor=white&style=for-the-badge"/>
</div>

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Data and Backups](#data-and-backups)

## About

Self-hosted inventory for 3D printer filament. Spoolbox shows what is loaded in the printer, what is drying, and what sits on the shelf, and tracks how much filament is left on every spool.

It is built around a Bambu Lab X2D with its AMS 2 Pro, a Sovol SH01 filament dryer and a storage area, but the zones are easy to adapt.

<!--
Once you have a screenshot, put it in docs/screenshots/ and uncomment:

<div align="center">
  <img src="docs/screenshots/board.png" alt="The board" width="800"/>
</div>
-->

## Features

- Board with drag and drop between the AMS (4 slots), the dryer (2 slots), storage and a buffer for new spools
- Confirmation before swapping two spools
- Remaining filament computed from the weight on the scale minus the weight of the spool support
- Spool icons that reflect each material (PLA, PETG, TPU, ABS, ASA, PC, PA, PVA, HIPS)
- Color palette with a custom color picker
- Inventory of spool supports and printed spool cores, with live availability in the form
- Filament list with accent-insensitive search, filters and sorting
- Low stock alert with a configurable threshold
- Export and import of all data as a versioned JSON file
- English and French interface, light, dark and system themes, responsive layout

## Tech Stack

- **Runtime**: [Bun](https://bun.com)
- **Framework**: [SvelteKit](https://svelte.dev/docs/kit) with the Bun adapter, Svelte 5
- **UI**: [Tailwind CSS](https://tailwindcss.com) 4 and [shadcn-svelte](https://shadcn-svelte.com)
- **Database**: SQLite through `bun:sqlite`, with plain SQL migrations
- **Forms**: [Superforms](https://superforms.rocks) and [Zod](https://zod.dev)
- **i18n**: [Paraglide](https://inlang.com/m/gerre34r/library-inlang-paraglideJs)
- **Logging**: [Pino](https://getpino.io)
- **Tooling**: ESLint, Prettier, svelte-check, Lefthook, mise

## Getting Started

You need Bun 1.4 or newer. The versions used for development are pinned in `mise.toml`.

```bash
mise install            # optional: installs Bun and Lefthook
bun install
lefthook install        # git hooks: format, lint and type-check before each commit
cp .env.example .env
bun run db:seed         # optional: demo data
bun run dev
```

The app is then available on <http://localhost:3000>. Migrations are applied automatically when the server starts.

### Scripts

| Script             | Description                                            |
| ------------------ | ------------------------------------------------------ |
| `bun run dev`      | Start the development server                           |
| `bun run build`    | Build the production server into `build/`              |
| `bun run start`    | Run the production build                               |
| `bun run preview`  | Preview the production build with Vite                 |
| `bun run check`    | Type-check the project                                 |
| `bun run lint`     | Lint the project                                       |
| `bun run format`   | Format the project with Prettier                       |
| `bun run db:seed`  | Add demo data (refuses to run on a non-empty database) |
| `bun run db:clear` | Delete all data, after confirmation                    |
| `bun run db:fresh` | Clear, then seed                                       |
| `bun test`         | Run the tests (in `tests/`, on an in-memory database)  |

## Configuration

| Variable        | Default              | Description                                                       |
| --------------- | -------------------- | ----------------------------------------------------------------- |
| `DATABASE_PATH` | `./data/spoolbox.db` | Location of the SQLite database                                   |
| `LOG_LEVEL`     | `info`               | Pino log level                                                    |
| `ALLOWED_HOSTS` |                      | Comma-separated hostnames accepted by the dev and preview servers |

The production server is configured by the Bun adapter, whose variables are documented in the [SvelteKit docs](https://svelte.dev/docs/kit/adapter-bun):

| Variable          | Default | Description                                                                                                                |
| ----------------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `PORT`            | `3000`  | Port the server listens on                                                                                                 |
| `HOST`            |         | Address the server listens on (`0.0.0.0` in the Docker image)                                                              |
| `ORIGIN`          |         | Public address of the app, as typed in the browser. Without it the adapter assumes `https`, and forms fail over plain HTTP |
| `BODY_SIZE_LIMIT` | `512K`  | Maximum request size, which also limits an imported backup (`5M` in the Docker image)                                      |

## Deployment

```bash
mkdir -p data
sudo chown -R 1001:1001 data
docker compose up -d --build
```

The container runs as an unprivileged user (uid and gid `1001`), so the folder mounted on `/app/data` must belong to it. Keep that folder on a local disk: SQLite's WAL mode is not reliable on network file systems.

Set `ORIGIN` in `docker-compose.yml` to the address you type in your browser: `http://<ip>:3000` on a local network, or `https://<domain>` behind a reverse proxy. The container exposes `/health`, which answers only when the database responds.

To update, pull the new code and run `docker compose up -d --build` again: your data stays in `./data`, and new migrations are applied when the server starts.

Spoolbox has **no authentication**: run it on a trusted network, or behind a reverse proxy that handles access.

## Data and Backups

- **Export and import**: the Settings page downloads all your data as `spoolbox-YYYY-MM-DD.json` and restores it from a file. An import replaces everything, in a single transaction, after a confirmation.
- **Database file**: to copy the SQLite file itself, use SQLite's own command rather than copying the file while the app runs:

  ```bash
  sqlite3 data/spoolbox.db ".backup 'data/backup.db'"
  ```

- **Migrations** live in `migrations/` and are applied in order, once each. After the first real deployment, never edit a migration that has already been applied: add a new one.

---

<div align="center">
  Made with ❤️ by <a href="https://github.com/Zarox28">Zarox28</a>
</div>
