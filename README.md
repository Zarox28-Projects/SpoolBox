<div align="center">
    <h1>Spoolbox</h1>
    <img src="https://img.shields.io/badge/Svelte-%23f1413d.svg?logo=svelte&logoColor=white&style=for-the-badge"/>
    <img src="https://img.shields.io/badge/Bun-000000.svg?logo=bun&logoColor=white&style=for-the-badge"/>
    <img src="https://img.shields.io/badge/SQLite-003B57.svg?logo=sqlite&logoColor=white&style=for-the-badge"/>
    <br/><br/>
    <a href="https://github.com/user-attachments/assets/8c1a2926-f48a-4918-8263-a04f4a6adaef">
        <img src="https://github.com/user-attachments/assets/711f4265-4fe2-41bc-8f65-5cf33a8577b1" width="720" alt="Spoolbox teaser"/>
    </a>
    <br/>
    <sub>The teaser video, including its motion graphics, voice-over and music, was made with AI.</sub>
</div>

---

## Table of Contents

- [About](#about)
- [Project Status](#project-status)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Authentication](#authentication)
- [Deployment](#deployment)
- [Data and Backups](#data-and-backups)
- [License](#license)

## About

Self-hosted inventory for 3D printer filament. Spoolbox shows what is loaded in the printer, what is drying, and what sits on the shelf, and tracks how much filament is left on every spool.

The idea is to have one place that mirrors where every spool physically is, so you never have to guess which spool is in which slot, whether it has been dried, or whether there is enough left for the next print. You move a spool on the board when you move it in real life, and you weigh it to know what remains.

It is built around a Bambu Lab X2D with its AMS 2 Pro, a Sovol SH01 filament dryer and a storage area, but the zones are easy to adapt.

## Project Status

Spoolbox is a tool made for my own use. It does exactly what I need for my setup, and I do not plan to adapt it to other setups or to add features for other people.

It is also designed for a single user. There is one account, created on the first start, and no way to register more: everything in the app, including the filaments and the settings, is shared by whoever can log in, and nothing is separated per user.

That said, you are welcome to use it as a base for your own project: fork it, change it, build something different from it. The only thing I ask is to be credited, see [License](#license).

## Features

- Board with drag and drop between the AMS (4 slots), the dryer (2 slots), storage and a buffer for new spools
- Confirmation before swapping two spools, and an undo button after every move
- Remaining filament computed from the weight on the scale minus the weight of the spool support
- 14 materials, including the carbon and glass fiber variants (PLA-CF, PETG-CF, ABS-GF, PA-CF, PET-CF, PPS-CF), each with its own spool icon
- Materials guide with the use, difficulty, requirements and heat, UV, impact and stiffness ratings of every material, with search, filters and sorting, and the number of spools you own for each
- Color palette with a custom color picker
- Inventory of spool supports and printed spool cores, with live availability in the form
- Filament list with accent-insensitive search, filters and sorting
- Low stock alert with a configurable threshold
- Password login, with optional single sign-on through any OpenID Connect provider such as Authentik
- Export and import of all data as a versioned JSON file
- English and French interface, light, dark and system themes, responsive layout<img width="1280" height="720" alt="Spoolbox preview" src="https://github.com/user-attachments/assets/2814e841-66ec-4f7c-8c03-931b9cfa682b" />


## Tech Stack

- **Runtime**: [Bun](https://bun.com)
- **Framework**: [SvelteKit](https://svelte.dev/docs/kit) with the Bun adapter, Svelte 5
- **UI**: [Tailwind CSS](https://tailwindcss.com) 4 and [shadcn-svelte](https://shadcn-svelte.com)
- **Database**: SQLite through `bun:sqlite`, with plain SQL migrations
- **Forms**: [Superforms](https://superforms.rocks) and [Zod](https://zod.dev)
- **Authentication**: argon2id passwords through `Bun.password`, [openid-client](https://github.com/panva/openid-client) for single sign-on
- **i18n**: [Paraglide](https://inlang.com/m/gerre34r/library-inlang-paraglideJs)
- **Logging**: [Pino](https://getpino.io)
- **Tooling**: ESLint, Prettier, svelte-check, Lefthook, mise

## Getting Started

You need Bun 1.4 or newer. The versions used for development are pinned in `mise.toml`.

```bash
mise install            # optional: installs Bun and Lefthook
bun install
cp .env.example .env
bun run db:seed         # optional: demo data
bun run dev
```

The app is then available on <http://localhost:3000>. Migrations are applied automatically when the server starts. On the first start, the password of the initial account is printed in the console, see [Authentication](#authentication).

### Scripts

| Script               | Description                                                    |
| -------------------- | -------------------------------------------------------------- |
| `bun run dev`        | Start the development server                                   |
| `bun run build`      | Build the production server into `build/`                      |
| `bun run start`      | Run the production build                                       |
| `bun run preview`    | Preview the production build with Vite                         |
| `bun run check`      | Type-check the project                                         |
| `bun run lint`       | Lint the project                                               |
| `bun run format`     | Format the project with Prettier                               |
| `bun test`           | Run the tests                                                  |
| `bun run db:seed`    | Add demo data (refuses to run on a non-empty database)         |
| `bun run db:clear`   | Delete all data, after confirmation                            |
| `bun run db:fresh`   | Clear, then seed                                               |
| `bun run auth:reset` | Delete every account, a new admin is created at the next start |

## Configuration

| Variable        | Default              | Description                                                       |
| --------------- | -------------------- | ----------------------------------------------------------------- |
| `DATABASE_PATH` | `./data/spoolbox.db` | Location of the SQLite database                                   |
| `LOG_LEVEL`     | `info`               | Pino log level                                                    |
| `ALLOWED_HOSTS` |                      | Comma-separated hostnames accepted by the dev and preview servers |

The production server is configured by the Bun adapter, whose variables are documented in the [SvelteKit docs](https://svelte.dev/docs/kit/adapter-bun):

| Variable          | Default | Description                                                                                       |
| ----------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `HOST`, `PORT`    | `3000`  | Address the server listens on                                                                     |
| `ORIGIN`          |         | Public address of the app. **Required**, otherwise form submissions fail                          |
| `BODY_SIZE_LIMIT` | `512K`  | Maximum request size, which also limits the size of an imported backup (`5M` in the Docker image) |

The single sign-on provider is not configured with environment variables: it is set from the Settings page.

## Authentication

Every page and every `/api` route needs a session. Only `/login`, the single sign-on callbacks and `/health` are public.

### First start

When the database has no account, which is the case on a first install and on an existing deployment that has just received the authentication migration, Spoolbox creates an account named `admin` and prints its random password once in the console:

```text
╔═════════════════════════════════════════════╗
║  SPOOLBOX · FIRST START                     ║
║                                             ║
║  An account has been created. Log in with:  ║
║                                             ║
║    Username : admin                         ║
║    Password : ********************          ║
║                                             ║
║  Change them in Settings > Account.         ║
║  This password is shown only once.          ║
╚═════════════════════════════════════════════╝
```

With Docker, read it with `docker logs <container>`. Then change the username and the password in **Settings > Account**. Changing the password logs out the other devices.

### Lost password

Delete the accounts, then restart Spoolbox: a new `admin` is created and its password is printed again. Your filaments are not touched.

```bash
bun run auth:reset                  # development
docker exec <container> bun -e "const {Database}=require('bun:sqlite');const d=new Database(process.env.DATABASE_PATH||'./data/spoolbox.db');d.run('PRAGMA foreign_keys=ON');console.log(d.run('DELETE FROM users').changes,'removed')"
docker restart <container>          # production
```

### Single sign-on

Spoolbox can log users in with any OpenID Connect provider. The password login stays available, so a wrong provider setting cannot lock you out. Here is how to set it up with [Authentik](https://goauthentik.io):

1. **Create the application** in Authentik, with an **OAuth2/OpenID Provider**. The slug of the application becomes part of the issuer.
2. **Client type**: Confidential.
3. **Redirect URIs**: copy the address shown in **Settings > Single sign-on**, `https://<your-address>/auth/oidc/callback`, in **Strict** mode. Add one entry per address you use.
4. **Signing key**: select one. Without a key, Authentik signs the tokens with HS256, which Spoolbox does not accept.
5. **Scopes**: `openid` and `profile`. Keep the default **Subject Mode**, the hashed user ID: it never changes.
6. **Restrict the access** of the application to a group that contains only the people allowed in, see the note below.
7. In **Settings > Single sign-on**, enter the issuer (`https://<authentik>/application/o/<slug>/`, with its trailing slash), the client ID and the client secret, enable single sign-on and save. Spoolbox contacts the provider before saving and refuses a configuration that does not answer.

A **Log in with SSO** button then appears on the login page.

**How accounts are linked.** The first time someone logs in with the provider, Spoolbox looks for the account whose username is the same as the provider's username, ignoring the case: `alice` in Authentik signs in to the account `Alice`. The two are then linked through the provider's stable identifier, so renaming either side later changes nothing. An identity without a matching account is refused, nothing is created. An account already linked to another identity is never taken over.

> [!IMPORTANT]
> The automatic link trusts the username given by the provider. Restrict the application to the right people in the provider, otherwise anyone who can create a user with the same name could sign in to your account.

> [!NOTE]
> The client secret is stored as plain text in the database, like any other setting. It is not part of the exported backups. If the provider uses a certificate from a private authority, the server must trust it, otherwise Spoolbox cannot reach the provider.

### Sessions

Sessions last 30 days and are extended while the app is used. Only a hash of each session token is stored. After 5 failed logins, the client is blocked for 5 minutes. The session cookie is flagged `Secure` only when the app is served over HTTPS, so a plain `http://<ip>:<port>` address on a local network works.

## Deployment

```bash
mkdir -p data
sudo chown -R 1001:1001 data
docker compose up -d --build
docker logs spoolbox            # the password of the initial account is printed here
```

The container runs as an unprivileged user (uid and gid `1001`), so the folder mounted on `/app/data` must belong to it. Keep that folder on a local disk: SQLite's WAL mode is not reliable on network file systems.

Set `ORIGIN` in `docker-compose.yml` to the address you type in your browser: `http://<ip>:3000` on a local network, or `https://<domain>` behind a reverse proxy. The single sign-on redirect address is built from it. The container exposes `/health`, which answers without a session and only when the database responds.

Behind a reverse proxy, set `ADDRESS_HEADER=X-Forwarded-For` so that Spoolbox sees the real address of each client, and `XFF_DEPTH` to the number of proxies in front of it (`1` by default). Without it, every client shares the address of the proxy, and five failed logins from anyone block the login for everybody, see [Sessions](#sessions). Only set it when the proxy overwrites that header, otherwise a client can forge its address and bypass the limit.

Updating an existing deployment applies the new migrations and creates the initial account, see [Authentication](#authentication): check the logs after the first start.

## Data and Backups

- **Export and import**: the Settings page downloads all your data as `spoolbox-YYYY-MM-DD.json` and restores it from a file. An import replaces everything, in a single transaction, after a confirmation. Accounts, sessions and the single sign-on settings are neither exported nor replaced by an import.
- **Database file**: to copy the SQLite file itself, use SQLite's own command rather than copying the file while the app runs:

  ```bash
  sqlite3 data/spoolbox.db ".backup 'data/backup.db'"
  ```

  This copy contains the accounts, the password hashes and the single sign-on client secret: keep it private.

- **Migrations** live in `migrations/` and are applied in order, once each. After the first real deployment, never edit a migration that has already been applied: add a new one.

## License

Spoolbox is released under the [MIT License](LICENSE). You can reuse, modify and build on this code, including for your own projects, as long as you keep the copyright notice and the license text in your copies. That notice credits Zarox28, so please also mention Spoolbox as the origin of your project, for example in your README.

The software is provided as is, without warranty of any kind.

---

<div align="center">
  Made with ❤️ by <a href="https://github.com/Zarox28">Zarox28</a>
</div>
