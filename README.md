<div align="center">

# VOLTEX

### A neon 3D arcade racing game that runs in the browser

Race three rivals across four circuits, climb a 20-level championship, upgrade your garage, or challenge friends in a multiplayer room.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r184-000000?logo=threedotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-4169E1?logo=postgresql&logoColor=white)

</div>

## Contents

- [Hackathon Experience & Achievements](#hackathon-experience--achievements)
- [Features](#features)
- [Screenshots](#screenshots)
- [Controls](#controls)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API](#api)
- [Database and payments](#database-and-payments)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)

## Hackathon Experience & Achievements

**Prompt and Play 2026 – Game Development Hackathon (ZINC x Replit) | May 2026**

- Developed a game prototype (**VOLTEX**) using Replit and AI-assisted rapid prototyping tools.
- Qualified as one of approximately **30 teams selected from more than 1,300 applicants**.

## Features

**Racing**
- Three-lap races on four circuits: **Neon Oval**, **Desert Storm**, **Green Valley** and the low-grip **Glacier Run**
- Frame-rate-independent arcade driving with rechargeable nitrous and boost pads
- AI rivals that brake for corners and overtake, with top speeds rising through the championship

**Modes**
- **Championship:** 20 levels; finishing a race unlocks the next
- **Free Race:** pick a track and Easy, Medium or Hard
- **Multiplayer:** real-time races in rooms joined by code (up to 6 players), with a Leave race button
- **Records:** best times saved in your browser

**Garage and shop**
- Three cars (Phantom X1, Neon Ghost, Titan Void) with speed, acceleration and handling upgrades
- Credits earned by racing
- Optional credit packs through Stripe Checkout for signed-in players, verified and stored on the server

**Sound and accessibility**
- Recorded V8 engine that follows speed and throttle, with synthesized tyre, brake, off-road, nitrous and race cues
- Original race soundtrack generated in code, music volume slider and mute
- Rebindable keys and an on-screen touch layout for phones

## Screenshots

All images were captured from the running game.

### Menus

| Mode selection | Championship |
| :---: | :---: |
| ![Mode selection](docs/screenshots/mode-select.jpg) | ![Championship level grid](docs/screenshots/championship.jpg) |
| Choose Championship, Free Race or Multiplayer. | Twenty levels across four tracks. |

| Free race | Garage |
| :---: | :---: |
| ![Free race setup](docs/screenshots/free-race.jpg) | ![Garage](docs/screenshots/garage.jpg) |
| Pick a track and difficulty. | Buy cars and upgrade them. |

| Shop | Records |
| :---: | :---: |
| ![Shop credit packs](docs/screenshots/shop.jpg) | ![Records](docs/screenshots/records.jpg) |
| Credit packs, shown to a guest. | The board before any time is saved. |

| Settings | Multiplayer lobby |
| :---: | :---: |
| ![Settings](docs/screenshots/settings.jpg) | ![Multiplayer lobby](docs/screenshots/multiplayer-lobby.jpg) |
| Sound, platform and key bindings. | Share the room code, then start. |

### On the track

| Neon Oval | Desert Storm |
| :---: | :---: |
| ![Racing on Neon Oval](docs/screenshots/race-neon-oval.jpg) | ![Racing on Desert Storm](docs/screenshots/race-desert-storm.jpg) |

| Green Valley | Glacier Run |
| :---: | :---: |
| ![Racing on Green Valley](docs/screenshots/race-green-valley.jpg) | ![Racing on Glacier Run](docs/screenshots/race-glacier-run.jpg) |

**Pause menu**

![Pause menu](docs/screenshots/race-paused.jpg)

### Mobile

| Main menu | Garage | Race with touch controls |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-main-menu.jpg" width="240" alt="Mobile main menu"> | <img src="docs/screenshots/mobile-garage.jpg" width="240" alt="Mobile garage"> | <img src="docs/screenshots/mobile-race.jpg" width="240" alt="Mobile race"> |

## Controls

| Action | Default key |
| --- | --- |
| Accelerate | `↑` |
| Brake / reverse | `↓` |
| Steer | `←` `→` |
| Nitrous boost (when full) | `Space` |
| Pause (solo races) | `P` or `Esc` |

Driving keys can be changed in **Settings**. On a phone, choose the **Mobile** platform there for touch buttons.

## Tech stack

| Area | Tools |
| --- | --- |
| Web app | React 19, TypeScript, Vite, Tailwind CSS 4 |
| 3D | Three.js, React Three Fiber, drei |
| Audio | Web Audio API |
| Server | Node.js 24, Express 5, `ws` (WebSocket), Pino |
| Data | PostgreSQL, Drizzle ORM, Zod |
| Accounts and payments | Clerk, Stripe Checkout, `stripe-replit-sync` |
| Tooling | pnpm workspaces, esbuild, Orval (OpenAPI code generation) |

## Architecture

```mermaid
flowchart LR
  Web["Web app<br/>React + Three.js"] -->|"/api (HTTP)"| API["API server<br/>Express"]
  Web <-->|"/api/ws (WebSocket)"| API
  API --> DB[("PostgreSQL")]
  API --> Stripe["Stripe"]
  Web --> Clerk["Clerk"]
  API --> Clerk
```

Driving, AI, audio, race progress and race winnings run in the browser. The server handles multiplayer rooms, purchased credits and payments.

```text
artifacts/
  3d-game/          The game (React + Three.js)
    src/components/ 3D scene, HUD and UI
    src/lib/        Physics, AI, audio, tracks, economy, settings
    src/pages/      Screens
  api-server/       HTTP API, WebSocket rooms, Stripe webhook
  mockup-sandbox/   Development-only UI preview tool
lib/
  db/               Drizzle schema
  api-spec/         OpenAPI definition and code generation
  api-zod/          Generated validation schemas
  api-client-react/ Generated API client
scripts/            Stripe product seeding
attached_assets/    Engine sound recording used by the game
docs/screenshots/   Images shown in this README
```

## Getting started

The project is built and configured for [Replit](https://replit.com).

### On Replit (recommended)

1. Import this repository.
2. Add a PostgreSQL database and set up Replit-managed Clerk authentication.
3. Install and prepare the database:
   ```bash
   pnpm install --frozen-lockfile
   pnpm --filter @workspace/db run push
   ```
4. Start the **web** and **API Server** workflows.
5. For the shop, connect the Stripe integration, then create the products and restart the API server:
   ```bash
   pnpm --filter @workspace/scripts run seed-shop
   ```

### Locally

Requirements: **Linux x64**, Node.js 24, pnpm, PostgreSQL and a [Clerk](https://clerk.com) application.

> `pnpm-workspace.yaml` leaves out native build tools for other platforms. On macOS, Windows or ARM, remove the matching `'-'` entries under `overrides` and reinstall.

```bash
git clone https://github.com/rsn026/VOLTEX.git
cd VOLTEX
pnpm install --frozen-lockfile

# set the variables listed in .env.example, then create the tables
pnpm --filter @workspace/db run push

# terminal 1: API server
PORT=8080 pnpm --filter @workspace/api-server run dev

# terminal 2: web app
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/3d-game run dev
```

Open `http://localhost:5173` for solo racing.

The web app calls the API on its own origin, and the dev server has no `/api` proxy. **Multiplayer and the shop need a reverse proxy** that sends `/api` (including WebSocket upgrades) to port 8080 and everything else to port 5173. The shop also needs the Replit Stripe connection, so it does not work locally as written.

### Checks

```bash
pnpm run typecheck
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/3d-game run build
pnpm --filter @workspace/api-server run build
```

`pnpm --filter @workspace/api-server run test` checks shop spending and multiplayer rooms. It writes temporary rows to `DATABASE_URL`, so use a development database. There are no automated gameplay or UI tests.

## Configuration

| Variable | Used by | Purpose |
| --- | --- | --- |
| `PORT` | web, API | Port to listen on (required) |
| `BASE_PATH` | web | Public base path, usually `/` (required) |
| `DATABASE_URL` | API, database tools | PostgreSQL connection string |
| `CLERK_PUBLISHABLE_KEY` | API | Clerk publishable key |
| `CLERK_SECRET_KEY` | API | Clerk secret key |
| `VITE_CLERK_PUBLISHABLE_KEY` | web | Clerk publishable key (required) |
| `VITE_CLERK_PROXY_URL` | web | Clerk proxy URL in production (optional) |
| `LOG_LEVEL` | API | Log verbosity (optional) |

Stripe keys are not environment variables here: the server reads them from the Replit Stripe connection.

## API

All routes are under `/api`.

| Method | Route | Sign-in | Description |
| --- | --- | :---: | --- |
| GET | `/healthz` | No | Health check |
| GET | `/shop/packages` | No | Credit packs on sale |
| GET | `/shop/wallet` | Yes | Purchased credits and unlocks |
| POST | `/shop/spend` | Yes | Buy a car or upgrade: `{ itemId }`, charged in full to purchased credits |
| POST | `/shop/checkout` | Yes | Start Stripe Checkout: `{ packageId, returnUrl }` |
| GET | `/shop/verify-session?id=` | No | Confirm a payment and credit the buyer once |
| POST | `/stripe/webhook` | Stripe signature | Fulfil completed checkouts |

**Multiplayer WebSocket** (`/api/ws`, JSON messages): clients send `create_room`, `join_room`, `player_state`, `start_race` and `player_finished`.

## Database and payments

The schema lives in `lib/db/src/schema/shop.ts`:

| Table | Holds |
| --- | --- |
| `shop_wallets` | Unspent purchased credits per player |
| `shop_unlocks` | Items bought with purchased credits |
| `shop_fulfilled_sessions` | Processed Checkout sessions, so none is credited twice |

`stripe-replit-sync` creates and maintains its own Stripe tables when the API server starts. Pack definitions are in `artifacts/api-server/src/lib/shopPackages.ts`.

## Deployment

The repository is set up for Replit publishing: the web app is served as static files at `/` and the API as a Node service at `/api` (see each `.replit-artifact/artifact.toml`). Publish from Replit after the database, Clerk and Stripe are configured.

## Known limitations

- Cars do not collide with each other or with barriers, and there is no gearbox.
- Race winnings, records, settings and championship progress are stored in the browser, so players can edit them.
- An item is paid for with either race winnings or purchased credits, never a mix.
- Multiplayer rooms are held in server memory, so they need a single server instance and reset on restart.
- The post-race advertisement screen uses placeholders; no ad network is connected.

## Credits

The engine recording is `freesound_community-audi-v8-acceleration-sound` in `attached_assets/`.
