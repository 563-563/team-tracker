# Team Tracker — Design Doc

**Status:** Draft v2 — 2026-06-11 (revised after reviewing the team's daily morning huddles; names in this public copy are fictionalized)
**Goal:** Replace ClickUp for day-to-day team coordination with something radically simpler, built around three questions: *who owns what, when is it due, and what do we need to talk about in this meeting?*

---

## 1. Problem

ClickUp does everything, which means the team spends time fighting the tool instead of using it. We don't need custom fields, automations, sprints, docs, whiteboards, or seven view types. We need:

- A flat, honest list of **deliverables** with one owner, one client, and one due date each.
- A **meeting mode** that answers "what's coming up, what are we waiting on, what's blocked" without anyone preparing for it.
- A **timeline** so deadlines are visible at a glance.
- **Meeting notes** where action items become tracked deliverables instead of dying in a doc.

### What the morning calls told us

The team runs a ~20-minute huddle in its all-hands channel every weekday morning. Reviewing two weeks of huddle notes, every call has the same shape, and the tool should mirror it:

1. **Per-client run-through** — deliverables are discussed client by client (Solara, Driftpay, Helio, Swapfest, Podlife, Northwind…), each with hard publish dates.
2. **Today's publishing schedule** — "what goes live today / tomorrow / Thursday" is settled on every call.
3. **External blockers dominate** — unresponsive clients, pending payments, missing briefs. "Waiting on client" is the most common stuck state, not internal blockage.
4. **Per-person action items** — 5–7 assigned by name each call.

And the mandate, verbatim from the team lead (2026-06-11): rebuild the tracker to *"shift focus from 'what have you done' to 'what are you doing and what's coming up.'"* Meeting mode leads with the forward-looking sections for exactly this reason.

The model was validated against a real signed client deliverables sheet: named deliverables in **flexible month windows** (→ month buckets, end-of-month dues), a monthly recurring feature ×3 (→ three rows), editorial/video split (→ `kind`), TBD items (→ "(TBD)" in the title, refined later), and **always-on distribution services** that are not deliverables (→ they live in the client's engagement notes, not on the board).

## 2. Non-goals (the anti-ClickUp list)

Deliberately out of scope, including for future versions unless something forces the issue:

- Subtasks, checklists, dependencies, recurring tasks
- Custom fields, tags, multiple status pipelines, automations (the one `client` field is the deliberate exception — it's how the team actually talks about work)
- Comments/threads on tasks — discussion happens in Slack/meetings. The tool does support **dated progress notes** on an item (one-liners stamped with date + author, written during the call); what stays out is replies, mentions and notification machinery.
- Time tracking, estimates, sprints, goals/OKRs
- Notifications/emails (v1 — see Future)
- Roles & permissions (everyone is an equal editor)
- Mobile apps (responsive web is enough)

If a feature request can be solved by writing a clearer deliverable title, we do that instead.

## 3. Users & access

- Single team, ~5–15 people.
- **Auth:** one shared team passcode. Entering it sets a signed session cookie (long-lived, ~90 days). On first visit you pick (or create) your name from the member list — stored in the session so changes are attributed to you.
- No per-user accounts, no password resets, no roles. Rotating the passcode (env var) invalidates everyone.

This is deliberately low-security: fine for coordination data, not for secrets. The URL itself is unguessable as a second soft layer.

## 4. Core concepts & data model

Seven tables. That's the whole model.

### `members`
| field | type | notes |
|---|---|---|
| id | int pk | |
| name | text | display name |
| color | text | hex, auto-assigned; used for avatars/timeline |
| active | bool | soft-remove people who leave |

### `clients`
| field | type | notes |
|---|---|---|
| id | int pk | |
| name | text | e.g. "Solara", "Driftpay", "Helio" |
| color | text | hex, auto-assigned; used on cards/timeline |
| notes | text | engagement terms, e.g. "month-to-month, 2 editorial + 1 video per month" |
| start_month | YYYY-MM, nullable | "Month 1" of the engagement; null = deal pending. Clients work month-to-month with 1–3 deliverables/month — forecast is bucketed by month relative to this. |
| active | bool | archive when the engagement ends |

Internal work (the newsletter, this tool) just has no client. Clients are created inline from the deliverable form — no separate admin screen; `notes` is edited from the client view.

### `deliverables`
| field | type | notes |
|---|---|---|
| id | int pk | |
| title | text | the deliverable, stated as an outcome |
| notes | text | optional freeform markdown |
| owner_id | fk → members, nullable only while `planned` | exactly one owner once work is real |
| client_id | fk → clients, nullable | null = internal work |
| status | enum | `planned` · `todo` · `in_progress` · `waiting` · `blocked` · `done` |
| status_note | text | required when status = waiting (who/what we're waiting on) or blocked (why) |
| kind | enum | `editorial` · `graphics` · `video` · `newsletter` · `livestream` · `social` · `other` (default) — shown as a small tag (other untagged); the board filters on it |
| due_date | date | nullable, but the UI nags |
| meeting_id | fk → meetings, nullable | set when created as an action item |
| position | real | manual ordering within a board column (fractional ranking) |
| created_at / updated_at / completed_at | timestamps | |

`waiting` vs `blocked`: **waiting** means the ball is in someone else's court (client hasn't replied, payment pending, brief missing) — the dominant stuck state on the morning calls. **blocked** means we're stuck on something we control. The UI shows *days in state* for both, computed from the latest `status_changed` activity row — that number is what keeps client-chasing honest.

`planned` is the **forecast**: contracted future deliverables entered as soon as a deal lands ("six articles over three months" → six planned rows with their dates). They're the only items that may be ownerless, and they're entered manually — no recurrence engine; typing six rows takes a minute. Promoting planned → todo requires picking an owner. If a planned item's due date enters the current week without an owner, meeting mode flags it as **needs owner** — forecast becoming real is a meeting decision, not a silent slip.

### `meetings`
| field | type | notes |
|---|---|---|
| id | int pk | |
| title | text | e.g. "Weekly editorial sync" |
| date | date | |
| notes | text | markdown |
| created_at | timestamp | |

### `deliverable_notes`
| field | type | notes |
|---|---|---|
| id | int pk | |
| deliverable_id | fk | |
| member_id | fk | author |
| body | text | one-liner progress note |
| at | timestamp | shown as the note's date |

Dated progress notes — "pinged them again, no reply", stamped with date and author. Added from the item editor (including during meeting mode); each one also writes an `activity` row (kind `note`) so it surfaces in "since last meeting".

### `topics`
| field | type | notes |
|---|---|---|
| id | int pk | |
| title | text | the research idea |
| notes | text | angle, sources, why it matters |
| member_id | fk → members, nullable | proposer |
| client_id | fk → clients, nullable | null = general |
| status | enum | `open` · `promoted` · `dropped` |
| deliverable_id | fk → deliverables, nullable | set when promoted |
| created_at / updated_at | timestamps | |

The idea backlog feeding the research call. A topic is *not* work — it has no owner, no due date, no status pipeline. It either gets **promoted** into a deliverable (with an owner → board, or unassigned → the client's forecast) or **dropped** with the reasoning kept (e.g. "coverage angle saturated"). Nothing else.

### `activity`
| field | type | notes |
|---|---|---|
| id | int pk | |
| deliverable_id | fk | |
| member_id | fk | who made the change |
| kind | enum | `created` · `status_changed` · `owner_changed` · `due_changed` · `edited` |
| detail | text | e.g. `in_progress → blocked` |
| at | timestamp | |

The `activity` table is what makes **meeting mode** work: "what changed since the last meeting" is just `activity` rows newer than the previous meeting's date. No one has to write a status update — using the tool *is* the status update.

Action items are not a separate entity: an action item **is** a deliverable with `meeting_id` set. One concept, one list, nothing falls between the cracks.

## 5. The six views

### 5.1 Board (home)
A Kanban board, columns by **status**: `todo` · `in progress` · `waiting` · `blocked` · `done`. A **filter bar** at the top has three rows of toggle buttons — **kind** (Editorial / Graphics / Video / Newsletters / Livestreams / Other), **client**, and **owner** — which combine, so "Elle's graphics work" or "all Solara newsletter items" is two clicks; clicking an active filter clears it. Filters apply to both board and list modes. The board tracks **committed deliverables only** — forecast (`planned`) lives in the client view and on the timeline, and joins the board the moment it's promoted with an owner. Cards show title · details · owner avatar · client chip · due date (red when overdue); waiting/blocked cards also show their `status_note` and days-in-state. **Click a card to edit everything in place** — title, details, client, owner, status (+ note), due date, plus the item's dated notes. Drag a card between columns to change status (dropping on waiting/blocked prompts for the note), or drop onto another card to reorder within a column (persisted via `position`). One "New deliverable" input pinned at top: type title, pick owner, optionally client, pick date, enter. The done column shows the last 14 days, then cards age out.

**List toggle:** the same data as a flat list, grouped by **client** (the order the morning call walks through) or by **owner**. Inline editing — click status to cycle it, click date to change it.

### 5.2 Meeting mode
A full-screen, large-type view designed to be shared on a call. Five sections, ordered forward-first — "what are you doing and what's coming up," not "what have you done":

1. **Up next** — due this week (Mon–Sun) grouped by client, mirroring the call's run-through order, with a shame-free **Overdue** subsection. Planned items due this week appear here flagged **needs owner** — the call is where forecast gets promoted to real work.
2. **Waiting on** — all `waiting` items with their notes and days waiting, sorted longest first. This is the chase list.
3. **Blocked** — all blocked items with their reasons.
4. **Since last meeting** — everything completed or changed since the previous meeting of the same title (from `activity`). Useful, but it comes after the forward-looking sections, collapsed by default.
5. **Action items** — a capture box; each entry becomes a deliverable (owner + due date required) linked to this meeting.

Opening meeting mode creates (or resumes) today's meeting record; notes typed during the call save to it.

### 5.3 Timeline
Two interchangeable views of the same due dates: **lanes** and a **month calendar** (items on their due day; ‹ › month nav; drag to a day to reschedule, click to edit).

Lanes: a horizontal lane per member, weeks across the top, deliverables as bars/dots placed by due date. Planned (ownerless) items sit in an **Unassigned** lane at the bottom, drawn hollow/dashed — visible forecast pressure that someone has to absorb. Toggle: lanes per **client** instead of per member, which turns the same view into a delivery calendar per engagement. Read-mostly: drag a bar to change its due date, click to open the item. Scope: current month ± a few weeks. Not a Gantt chart — no dependencies, no nesting.

### 5.4 Client view
Click any client chip (or pick from a client switcher) to get the whole engagement on one page — the view for "where are we with Driftpay?" before a client call:

1. **Header** — name, engagement `notes` (the contract shape: "6 articles over 3 months"), editable inline. **Archive** (hides from pickers/chips, keeps history — the default way to end an engagement) and **Delete** (detaches its deliverables to Internal; confirm warns) live here too.
2. **In flight** — open deliverables grouped by status, with days-in-state on waiting/blocked. The chase list for this one client.
3. **Forecast** — planned items bucketed by **engagement month** ("Month 1 · July 2026", "Month 2 · August 2026" …, numbered from `start_month`), matching how deals are actually sold: month-to-month, 1–3 deliverables per month. Each bucket has a quick-add (title + kind, due defaults to end of that month — refine the day later); "+ Add month" extends the schedule, and an Unscheduled bucket catches the rest. Ownerless items flagged.
4. **Delivered** — completed items, reverse-chronological. The receipts: what we've shipped, when, against what was promised.

Together, forecast + delivered against the engagement notes answers the honesty question per client: *are we ahead or behind on what we sold?*

### 5.5 Research
The topic backlog for the Wednesday research call. Quick-add a topic (optionally tagged to a client); each row shows proposer, age in days, and a notes preview. Click to expand: edit notes inline, then **Promote to deliverable** (pick owner + optional due date — or "Unassigned (forecast)" for client topics, which lands it in that client's forecast), **Drop** (kept with reasoning, reopenable), or delete. Promoted topics keep a link to the deliverable they became — the answer to "didn't we talk about this weeks ago?"

### 5.6 Meetings archive
Reverse-chronological list of past meetings: notes plus their action items and each item's current status. This is the institutional memory — "what did we agree three weeks ago and did it happen?"

## 6. Architecture

Optimized for near-zero hosting cost and near-zero ops.

- **Runtime:** Cloudflare Workers (free tier covers this comfortably)
- **API:** Hono (typed routes, tiny, made for Workers)
- **Database:** Cloudflare D1 (SQLite) via **Drizzle ORM** + drizzle-kit migrations
- **Frontend:** React + Vite, served as static assets from the same Worker. Single-page app calling the JSON API.
- **Validation:** Zod schemas shared between API and client
- **Testing:** Vitest for API/logic
- **Deploy:** `wrangler deploy` — one command, no servers

One repo, roughly:

```
/src
  /api        Hono routes (deliverables, meetings, members, activity, auth)
  /db         Drizzle schema + migrations
  /shared     Zod schemas + TS types used by both sides
  /web        React app (views: Board, MeetingMode, Timeline, ClientView, Meetings)
```

### API sketch
```
POST /api/auth                  passcode → session cookie
GET  /api/bootstrap             members + clients + open deliverables + last meeting (one call on load)
POST /api/clients               create (inline from deliverable form)
PATCH /api/clients/:id          edit notes / archive
GET  /api/clients/:id           client view: in-flight + forecast + delivered
POST /api/deliverables          create
PATCH /api/deliverables/:id     edit / status / owner / client / due (writes activity row)
GET  /api/meeting-mode?title=   computed sections for meeting view
POST /api/meetings              create/resume today's meeting
PATCH /api/meetings/:id         save notes
GET  /api/meetings              archive
```

No websockets in v1 — the app refetches on focus and after writes. For a small team this is indistinguishable from realtime and saves a lot of complexity.

## 7. Build plan

| Phase | Scope | Outcome |
|---|---|---|
| 1 | Repo scaffold, D1 + Drizzle schema, auth, deliverables + clients CRUD, Kanban board + list toggle | Usable board, deployed |
| 2 | Activity log + Meeting mode + meetings/notes/action items | Can run a real team meeting in it |
| 3 | Timeline view, client view, meetings archive, polish (overdue states, needs-owner flags) | Feature-complete v1 |
| 4 | Team onboarding: seed members, set passcode, retire ClickUp | Switched over |

Each phase ships deployed and usable — phase 1 alone is already better than not having the tool.

## 8. Future (explicitly not now)

- Slack digest: post "due this week / waiting on / blocked" to a channel each Monday
- Time off / availability: a `time_off` table (member, start, end) shown as shaded spans on timeline lanes plus a "who's out this week" line in meeting mode — the team already asks for holiday dates two weeks ahead, so this is a likely fast-follow
- CSV export
- Slack huddle-notes / Granola transcript import to pre-fill meeting notes and suggest action items (the morning huddles already produce AI notes with action-item lists)

## 9. Open questions

1. ~~Meeting cadence~~ **Resolved (2026-06-11):** one daily morning call (weekdays, 4–5am ET) plus a Wednesday research call — and the team is discussing merging the weeklies into it. Meeting mode keeps the title picker but defaults to "Morning call"; "since last meeting" usually means "since yesterday."
2. Does "due this week" mean calendar week (Mon–Sun) or next 7 days? *(Assuming Mon–Sun.)*
3. ~~Deliverable categories~~ **Resolved (2026-06-11):** yes, but as a `client` field, not a category — the morning calls are structured client-by-client, so the tool groups the same way.
