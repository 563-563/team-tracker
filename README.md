# Team Tracker

A deliberately simple ClickUp replacement for a small content team: a Kanban board of deliverables with single owners and clients, a meeting mode for running the daily call, a per-client view with a month-bucketed forecast, a research-topic backlog, and a timeline/calendar. See [DESIGN.md](DESIGN.md) for the full design.

**Live demo:** https://563-563.github.io/team-tracker/ — runs entirely in your browser (any passcode works; data is seeded fictional and persists in localStorage).

## Stack

Cloudflare Workers + Hono (API) · D1/SQLite via Drizzle (data) · React + Vite (UI). One repo, one deploy command, ~$0/month. The GitHub Pages demo swaps the API for an in-browser mock (`src/web/mock.ts`) sharing the same seed (`src/shared/demoData.ts`).

## Local development

```bash
npm install
npm run db:migrate:local   # create local D1 tables + demo seed
npm run build              # build web assets once (wrangler serves them)
npm run dev                # starts API on :8787 and Vite on :5173
```

Open http://localhost:5173 (hot reload, proxies /api to wrangler) or http://localhost:8787 (built assets).
Dev passcode is `demo-pass` (set in `wrangler.jsonc` vars). Log in with a seeded member name (Marco, Lena, Kara, Owen, Esme, Hugo, Greta, Hal, Aria, Elle, Sam) — or any new name, which creates a member.

The seed is generated: edit `src/shared/demoData.ts`, then `node --experimental-strip-types scripts/gen-seed.mjs` regenerates `migrations/0002_seed.sql`, keeping the SQL seed and the browser demo identical. To reset the local DB, bump `database_id` in `wrangler.jsonc` and re-run `npm run db:migrate:local`.

## Deploy (real backend)

```bash
npx wrangler login
npx wrangler d1 create team-tracker        # copy the database_id into wrangler.jsonc
npm run db:migrate:remote                  # delete 0002_seed.sql first for a clean start
npx wrangler secret put TEAM_PASSCODE      # the real team passcode
npx wrangler secret put SESSION_SECRET     # any long random string
npm run deploy
```

Then remove the dev `vars` from `wrangler.jsonc` and share the workers.dev URL + passcode with the team.

## What's in it

- **Board (home)** — Kanban by status: `todo · in progress · waiting · blocked · done`, with a filter bar (kind / client / owner), click-to-edit cards (title, details, client, owner, status, due date, dated notes), drag between columns, drag-reorder within a column with an insertion indicator.
- **Clients** — one page per engagement: editable engagement notes, "Month 1 =" start month, in-flight items with days-in-state, **forecast bucketed by engagement month** (Month 1 · Month 2 …) with per-month quick-add, delivered history, archive/delete.
- **Research** — topic backlog: propose, discuss, then **promote to deliverable** (linked) or drop with reasoning kept.
- **Meeting mode** — forward-first: *Up next* (due this week, by client, planned items flagged "needs owner") → *Waiting on* (longest first) → *Blocked* → *Since last meeting* (from the activity log) → action items → autosaving notes.
- **Timeline** — lanes per member or client, plus a month **calendar view**; drag to reschedule.
- **Archive** — every past meeting with notes and the current status of its action items.

Statuses: `waiting` = ball in someone else's court (with a required note and visible days-in-state); `blocked` = stuck on something we control; `planned` = forecast, the only status that may be ownerless.

## License

MIT
