# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

The app is VOLTEX, a 3D racing game (see `GAME_DESCRIPTION.md`).

## Running it

1. `pnpm install --frozen-lockfile`
2. Start the workflows: `artifacts/3d-game: web` (game, `/`), `artifacts/api-server: API Server` (`/api`, multiplayer WebSocket at `/api/ws`), and optionally `artifacts/mockup-sandbox: Component Preview Server`.

Ports and base paths come from each `artifact.toml`; the database uses the built-in `DATABASE_URL`.

**Shop payments:** need the Replit Stripe connection (no API keys in code). Without it the game runs, but the Shop fails to load and the API logs "Stripe initialization failed". After connecting, create the products with `pnpm --filter @workspace/scripts exec tsx src/seed-shop-products.ts`, then restart the API server.

**Accounts and credits:** sign-in uses Replit-managed Clerk (needed only to buy credits). Purchased credits live in the database (`lib/db/src/schema/shop.ts`); race winnings stay in `localStorage` and never reduce a server price (the server cannot verify them). Server tests: `pnpm --filter @workspace/api-server run test`. Item prices are duplicated in `artifacts/api-server/src/lib/shopItems.ts`, so change them together with `carDefs.ts` / `economy.ts`.

**Blocked packages:** the Replit package firewall rejects some older releases. `pnpm-workspace.yaml` holds the version floors and overrides that avoid them.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`)
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
