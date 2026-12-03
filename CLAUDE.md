# CLAUDE.md

Catalog SK — a Vietnamese-language product catalog (public catalog, dealer prices, admin, immersive 360°/3D viewers). Deployed at catalogsk.vercel.app (Vercel, region sin1). Connected to Lovable.

**Read `AGENTS.md` first** — it holds the binding architecture rules (theme engine, search, scroll/header, lightbox, immersive media, catalog history, etc.) and the Lovable git-history rules. This file only adds orientation.

## Git rules (from AGENTS.md)
- Never force-push, rebase, amend or squash already-pushed commits (history syncs with Lovable).
- Commits to the connected branch sync into Lovable; keep the branch working.

## Stack
TanStack Start (file routes, SSR) + React 19 + TypeScript + Tailwind 4 + Radix/shadcn UI, Supabase (DB/auth/storage, migrations in `supabase/migrations`), Drizzle schema in `drizzle/`, three.js + Marzipano for immersive viewers. Package manager: **bun**.

## Commands
- `bun run dev` — dev server
- `bun run build` — production build (`VITE_IMMERSIVE_DEMO=off` strips `demo/`)
- `bun run test` — `bun test src` (tests import from `bun:test`; not vitest)
- `bun run lint` / `bun run format`

## Layout
- `src/routes/` — file-based routes (`index`, `c.$categoryId…`, `chia-se.$shareId`, `d.$code`, `yeu-thich`, `auth`, …). `routeTree.gen.ts` is generated; don't edit.
- `src/data/` — API/server functions, queryOptions, repository (shared loader/component query options live here, not in route files).
- `src/lib/` — pure logic with `*.test.js` beside it (search, productFilter, publicScroll, themeEngine, vehiclePicker, immersive…).
- `src/components/` — `ui/` (shadcn), `admin/`, `catalog/`, `immersive/`, plus top-level shared components.
- `src/hooks/`, `src/integrations/` (supabase, lovable), `src/types/`.
- `public/` static assets (incl. `draco/` decoders), `docs/` user docs.

## Conventions
- UI text is Vietnamese; commit messages in the repo are Vietnamese.
- Keep logic pure in `src/lib` and add `bun:test` tests for it.
- Public catalog styling is scoped under `.sk-catalog`; keep mobile 60fps (transform/opacity animations).
- Don't share non-exported helpers between a route's loader and component.
