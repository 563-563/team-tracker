import { Hono } from 'hono';
import { getSignedCookie, setSignedCookie, deleteCookie } from 'hono/cookie';
import { drizzle } from 'drizzle-orm/d1';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { and, desc, eq, getTableColumns, gt, gte, inArray, isNotNull, lt, lte, ne, sql } from 'drizzle-orm';
import type { D1Database, Fetcher } from '@cloudflare/workers-types';
import { members, clients, deliverables, deliverableNotes, meetings, activity, topics } from '../db/schema';
import type { Status } from '../shared/types';
import { NOTE_STATUSES, STATUS_ORDER } from '../shared/types';

type Env = {
  Bindings: {
    DB: D1Database;
    ASSETS: Fetcher;
    TEAM_PASSCODE: string;
    SESSION_SECRET: string;
  };
  Variables: { memberId: number };
};

// Desaturated, factual hues — paper palette (matches the web app's theme)
const PALETTE = ['#9B2C2C', '#A9781F', '#3A7D44', '#3E6B8D', '#6B4F8C', '#2F7A78', '#A14E76', '#5C6B3C', '#8A5A3B', '#4E5D8C', '#B0622F'];
const KINDS = ['editorial', 'graphics', 'video', 'newsletter', 'livestream', 'social', 'other'];

const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);

// Monday–Sunday bounds of the week containing `day` (UTC)
function weekBounds(day: string): [string, string] {
  const dt = new Date(day + 'T00:00:00Z');
  const dow = (dt.getUTCDay() + 6) % 7; // 0 = Monday
  const mon = new Date(dt);
  mon.setUTCDate(dt.getUTCDate() - dow);
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);
  return [mon.toISOString().slice(0, 10), sun.toISOString().slice(0, 10)];
}

// When the current status was entered: latest status_changed row, else created_at.
// Columns are qualified by hand: drizzle renders ${deliverables.id} unqualified ("id"),
// which inside the correlated subquery would resolve to activity's own id.
const statusSince = sql<string>`coalesce((select max(a.at) from activity a where a.deliverable_id = "deliverables"."id" and a.kind = 'status_changed'), "deliverables"."created_at")`;

function selectDeliverables(db: DrizzleD1Database) {
  return db.select({ ...getTableColumns(deliverables), statusSince }).from(deliverables);
}

const app = new Hono<Env>();

// --- auth -------------------------------------------------------------

app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/auth') return next();
  const v = await getSignedCookie(c, c.env.SESSION_SECRET, 'session');
  if (!v) return c.json({ error: 'unauthorized' }, 401);
  c.set('memberId', Number(v));
  await next();
});

app.post('/api/auth', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { passcode?: string; name?: string } | null;
  const name = b?.name?.trim();
  if (!b?.passcode || !name) return c.json({ error: 'passcode and name required' }, 400);
  if (b.passcode !== c.env.TEAM_PASSCODE) return c.json({ error: 'wrong passcode' }, 401);

  const db = drizzle(c.env.DB);
  let [member] = await db
    .select()
    .from(members)
    .where(sql`lower(${members.name}) = lower(${name})`);
  if (!member) {
    const count = (await db.select({ id: members.id }).from(members)).length;
    [member] = await db
      .insert(members)
      .values({ name, color: PALETTE[count % PALETTE.length] })
      .returning();
  }
  await setSignedCookie(c, 'session', String(member.id), c.env.SESSION_SECRET, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
  });
  return c.json({ member });
});

app.post('/api/logout', (c) => {
  deleteCookie(c, 'session', { path: '/' });
  return c.json({ ok: true });
});

// --- bootstrap --------------------------------------------------------

app.get('/api/bootstrap', async (c) => {
  const db = drizzle(c.env.DB);

  const allMembers = await db.select().from(members).where(eq(members.active, true)).orderBy(members.name);
  const allClients = await db.select().from(clients).orderBy(clients.name);
  // Everything, including old done items — the client view's "Delivered" section is the
  // institutional memory per engagement. The board trims done >14d client-side.
  const items = await selectDeliverables(db).orderBy(sql`${deliverables.dueDate} is null`, deliverables.dueDate);
  const allTopics = await db.select().from(topics).orderBy(desc(topics.createdAt));
  const titles = await db.selectDistinct({ title: meetings.title }).from(meetings);

  let me = allMembers.find((m) => m.id === c.get('memberId'));
  if (!me) {
    [me] = await db.select().from(members).where(eq(members.id, c.get('memberId')));
    if (!me) return c.json({ error: 'unauthorized' }, 401);
  }
  return c.json({
    me,
    members: allMembers,
    clients: allClients,
    deliverables: items,
    topics: allTopics,
    meetingTitles: titles.map((t) => t.title),
  });
});

// --- research topics ----------------------------------------------------

app.post('/api/topics', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { title?: string; notes?: string; clientId?: number | null } | null;
  if (!b?.title?.trim()) return c.json({ error: 'title required' }, 400);
  const db = drizzle(c.env.DB);
  const t = now();
  const [topic] = await db
    .insert(topics)
    .values({
      title: b.title.trim(),
      notes: b.notes ?? '',
      memberId: c.get('memberId'),
      clientId: b.clientId ?? null,
      createdAt: t,
      updatedAt: t,
    })
    .returning();
  return c.json({ topic });
});

app.patch('/api/topics/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const b = (await c.req.json().catch(() => ({}))) as {
    title?: string;
    notes?: string;
    clientId?: number | null;
    status?: string;
    deliverableId?: number | null;
  };
  const db = drizzle(c.env.DB);
  const [cur] = await db.select().from(topics).where(eq(topics.id, id));
  if (!cur) return c.json({ error: 'not found' }, 404);
  const upd: Record<string, unknown> = { updatedAt: now() };
  if (typeof b.title === 'string' && b.title.trim()) upd.title = b.title.trim();
  if (typeof b.notes === 'string') upd.notes = b.notes;
  if ('clientId' in b) upd.clientId = b.clientId ?? null;
  if (b.status) {
    if (!['open', 'promoted', 'dropped'].includes(b.status)) return c.json({ error: 'invalid status' }, 400);
    upd.status = b.status;
  }
  if ('deliverableId' in b) upd.deliverableId = b.deliverableId ?? null;
  await db.update(topics).set(upd).where(eq(topics.id, id));
  const [topic] = await db.select().from(topics).where(eq(topics.id, id));
  return c.json({ topic });
});

app.delete('/api/topics/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const db = drizzle(c.env.DB);
  await db.delete(topics).where(eq(topics.id, id));
  return c.json({ ok: true });
});

// --- clients ----------------------------------------------------------

app.post('/api/clients', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { name?: string; notes?: string } | null;
  const name = b?.name?.trim();
  if (!name) return c.json({ error: 'name required' }, 400);
  const db = drizzle(c.env.DB);
  const [existing] = await db
    .select()
    .from(clients)
    .where(sql`lower(${clients.name}) = lower(${name})`);
  if (existing) return c.json({ client: existing });
  const count = (await db.select({ id: clients.id }).from(clients)).length;
  const [client] = await db
    .insert(clients)
    .values({ name, notes: b?.notes ?? '', color: PALETTE[(count + 3) % PALETTE.length] })
    .returning();
  return c.json({ client });
});

app.patch('/api/clients/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const b = (await c.req.json().catch(() => ({}))) as {
    name?: string;
    notes?: string;
    active?: boolean;
    startMonth?: string | null;
  };
  const db = drizzle(c.env.DB);
  const upd: Record<string, unknown> = {};
  if (typeof b.name === 'string' && b.name.trim()) upd.name = b.name.trim();
  if (typeof b.notes === 'string') upd.notes = b.notes;
  if (typeof b.active === 'boolean') upd.active = b.active;
  if ('startMonth' in b) {
    if (b.startMonth != null && !/^\d{4}-\d{2}$/.test(b.startMonth)) return c.json({ error: 'startMonth must be YYYY-MM' }, 400);
    upd.startMonth = b.startMonth || null;
  }
  if (Object.keys(upd).length) await db.update(clients).set(upd).where(eq(clients.id, id));
  const [client] = await db.select().from(clients).where(eq(clients.id, id));
  if (!client) return c.json({ error: 'not found' }, 404);
  return c.json({ client });
});

// Delete a client; its deliverables become internal (client_id = null).
app.delete('/api/clients/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const db = drizzle(c.env.DB);
  await db.update(deliverables).set({ clientId: null }).where(eq(deliverables.clientId, id));
  await db.delete(clients).where(eq(clients.id, id));
  return c.json({ ok: true });
});

// --- deliverables -----------------------------------------------------

app.post('/api/deliverables', async (c) => {
  const b = (await c.req.json().catch(() => null)) as {
    title?: string;
    notes?: string;
    ownerId?: number | null;
    clientId?: number | null;
    status?: Status;
    kind?: string;
    dueDate?: string;
    meetingId?: number;
  } | null;
  if (!b?.title?.trim()) return c.json({ error: 'title required' }, 400);
  const status: Status = b.status === 'planned' ? 'planned' : 'todo';
  if (status !== 'planned' && !b.ownerId) return c.json({ error: 'ownerId required (only planned items can be unassigned)' }, 400);

  const db = drizzle(c.env.DB);
  const t = now();
  const [{ maxPos }] = await db
    .select({ maxPos: sql<number>`coalesce(max("position"), 0)` })
    .from(deliverables);
  const [item] = await db
    .insert(deliverables)
    .values({
      title: b.title.trim(),
      notes: b.notes ?? '',
      ownerId: b.ownerId ?? null,
      clientId: b.clientId ?? null,
      dueDate: b.dueDate || null,
      meetingId: b.meetingId ?? null,
      status,
      kind: b.kind && KINDS.includes(b.kind) ? b.kind : 'other',
      position: maxPos + 10,
      createdAt: t,
      updatedAt: t,
    })
    .returning();
  await db
    .insert(activity)
    .values({ deliverableId: item.id, memberId: c.get('memberId'), kind: 'created', detail: '', at: t });
  const [withSince] = await selectDeliverables(db).where(eq(deliverables.id, item.id));
  return c.json({ deliverable: withSince });
});

app.patch('/api/deliverables/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const b = (await c.req.json().catch(() => ({}))) as {
    title?: string;
    notes?: string;
    ownerId?: number | null;
    clientId?: number | null;
    status?: Status;
    statusNote?: string;
    kind?: string;
    dueDate?: string | null;
    position?: number;
  };
  const db = drizzle(c.env.DB);
  const [cur] = await db.select().from(deliverables).where(eq(deliverables.id, id));
  if (!cur) return c.json({ error: 'not found' }, 404);

  const t = now();
  const upd: Record<string, unknown> = { updatedAt: t };
  const logs: { kind: string; detail: string }[] = [];

  // Owner first, so "promote planned + assign owner" works in one PATCH.
  const nextOwnerId = 'ownerId' in b ? (b.ownerId ?? null) : cur.ownerId;
  const nextStatus = b.status && b.status !== cur.status ? b.status : cur.status;
  if (nextStatus !== 'planned' && !nextOwnerId) {
    return c.json({ error: 'owner required: only planned items can be unassigned' }, 400);
  }

  if ('ownerId' in b && nextOwnerId !== cur.ownerId) {
    const ids = [cur.ownerId, nextOwnerId].filter((x): x is number => x != null);
    const ms = ids.length ? await db.select().from(members).where(inArray(members.id, ids)) : [];
    const nameOf = (mid: number | null) => (mid == null ? 'unassigned' : (ms.find((m) => m.id === mid)?.name ?? `#${mid}`));
    upd.ownerId = nextOwnerId;
    logs.push({ kind: 'owner_changed', detail: `${nameOf(cur.ownerId)} → ${nameOf(nextOwnerId)}` });
  }

  if (b.status && b.status !== cur.status) {
    if (!STATUS_ORDER.includes(b.status)) return c.json({ error: 'invalid status' }, 400);
    const note = (b.statusNote ?? '').trim();
    if (NOTE_STATUSES.includes(b.status) && !note) {
      return c.json({ error: b.status === 'waiting' ? 'waiting on what/whom? (statusNote required)' : 'blocked on what? (statusNote required)' }, 400);
    }
    upd.status = b.status;
    upd.statusNote = NOTE_STATUSES.includes(b.status) ? note : '';
    upd.completedAt = b.status === 'done' ? t : null;
    logs.push({ kind: 'status_changed', detail: `${cur.status} → ${b.status}${note ? ` (${note})` : ''}` });
  } else if (
    b.statusNote !== undefined &&
    NOTE_STATUSES.includes(cur.status as Status) &&
    b.statusNote !== cur.statusNote
  ) {
    upd.statusNote = b.statusNote;
    logs.push({ kind: 'edited', detail: `${cur.status} note updated` });
  }

  if ('clientId' in b && (b.clientId ?? null) !== cur.clientId) {
    upd.clientId = b.clientId ?? null;
    logs.push({ kind: 'edited', detail: 'client changed' });
  }

  if (typeof b.kind === 'string' && KINDS.includes(b.kind) && b.kind !== cur.kind) {
    upd.kind = b.kind;
    logs.push({ kind: 'edited', detail: `kind: ${cur.kind || '—'} → ${b.kind || '—'}` });
  }

  if ('dueDate' in b && (b.dueDate || null) !== cur.dueDate) {
    upd.dueDate = b.dueDate || null;
    logs.push({ kind: 'due_changed', detail: `${cur.dueDate ?? '—'} → ${b.dueDate || '—'}` });
  }

  if (typeof b.title === 'string' && b.title.trim() && b.title.trim() !== cur.title) {
    upd.title = b.title.trim();
    logs.push({ kind: 'edited', detail: `title: "${cur.title}" → "${b.title.trim()}"` });
  }
  if (typeof b.notes === 'string' && b.notes !== cur.notes) {
    upd.notes = b.notes;
    logs.push({ kind: 'edited', detail: 'notes updated' });
  }
  // Board reordering — not worth an activity entry.
  if (typeof b.position === 'number' && b.position !== cur.position) {
    upd.position = b.position;
  }

  await db.update(deliverables).set(upd).where(eq(deliverables.id, id));
  for (const l of logs) {
    await db
      .insert(activity)
      .values({ deliverableId: id, memberId: c.get('memberId'), kind: l.kind, detail: l.detail, at: t });
  }
  const [item] = await selectDeliverables(db).where(eq(deliverables.id, id));
  return c.json({ deliverable: item });
});

app.delete('/api/deliverables/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const db = drizzle(c.env.DB);
  await db.delete(activity).where(eq(activity.deliverableId, id));
  await db.delete(deliverableNotes).where(eq(deliverableNotes.deliverableId, id));
  await db.delete(deliverables).where(eq(deliverables.id, id));
  return c.json({ ok: true });
});

// --- dated progress notes ----------------------------------------------

app.get('/api/deliverables/:id/notes', async (c) => {
  const id = Number(c.req.param('id'));
  const db = drizzle(c.env.DB);
  const notes = await db
    .select({
      id: deliverableNotes.id,
      body: deliverableNotes.body,
      at: deliverableNotes.at,
      memberName: members.name,
    })
    .from(deliverableNotes)
    .innerJoin(members, eq(deliverableNotes.memberId, members.id))
    .where(eq(deliverableNotes.deliverableId, id))
    .orderBy(desc(deliverableNotes.at));
  return c.json({ notes });
});

app.post('/api/deliverables/:id/notes', async (c) => {
  const id = Number(c.req.param('id'));
  const b = (await c.req.json().catch(() => null)) as { body?: string } | null;
  const body = b?.body?.trim();
  if (!body) return c.json({ error: 'note body required' }, 400);
  const db = drizzle(c.env.DB);
  const [cur] = await db.select().from(deliverables).where(eq(deliverables.id, id));
  if (!cur) return c.json({ error: 'not found' }, 404);
  const t = now();
  const [note] = await db
    .insert(deliverableNotes)
    .values({ deliverableId: id, memberId: c.get('memberId'), body, at: t })
    .returning();
  // Notes show up in "since last meeting" via the activity log.
  await db.insert(activity).values({
    deliverableId: id,
    memberId: c.get('memberId'),
    kind: 'note',
    detail: body.length > 120 ? body.slice(0, 117) + '…' : body,
    at: t,
  });
  const [me] = await db.select().from(members).where(eq(members.id, c.get('memberId')));
  return c.json({ note: { id: note.id, body: note.body, at: note.at, memberName: me?.name ?? '' } });
});

// --- meetings ---------------------------------------------------------

// Create or resume today's meeting with this title
app.post('/api/meetings', async (c) => {
  const b = (await c.req.json().catch(() => null)) as { title?: string } | null;
  const title = b?.title?.trim();
  if (!title) return c.json({ error: 'title required' }, 400);

  const db = drizzle(c.env.DB);
  const d = today();
  let [meeting] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.title, title), eq(meetings.date, d)));
  if (!meeting) {
    [meeting] = await db.insert(meetings).values({ title, date: d, notes: '', createdAt: now() }).returning();
  }
  return c.json({ meeting });
});

app.patch('/api/meetings/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const b = (await c.req.json().catch(() => ({}))) as { notes?: string };
  const db = drizzle(c.env.DB);
  if (typeof b.notes === 'string') {
    await db.update(meetings).set({ notes: b.notes }).where(eq(meetings.id, id));
  }
  const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
  if (!meeting) return c.json({ error: 'not found' }, 404);
  return c.json({ meeting });
});

app.get('/api/meetings', async (c) => {
  const db = drizzle(c.env.DB);
  const all = await db.select().from(meetings).orderBy(desc(meetings.date), desc(meetings.createdAt));
  const items = await selectDeliverables(db).where(isNotNull(deliverables.meetingId));
  const withItems = all.map((m) => ({
    ...m,
    actionItems: items.filter((d) => d.meetingId === m.id),
  }));
  return c.json({ meetings: withItems });
});

// --- meeting mode -----------------------------------------------------

app.get('/api/meeting-mode', async (c) => {
  const meetingId = Number(c.req.query('meetingId'));
  const db = drizzle(c.env.DB);
  const [meeting] = await db.select().from(meetings).where(eq(meetings.id, meetingId));
  if (!meeting) return c.json({ error: 'meeting not found' }, 404);

  const [prev] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.title, meeting.title), lt(meetings.date, meeting.date)))
    .orderBy(desc(meetings.date))
    .limit(1);
  // No previous meeting of this title → show the last 7 days
  const cutoff = prev ? prev.createdAt : new Date(Date.now() - 7 * 864e5).toISOString();

  const since = await db
    .select({
      id: activity.id,
      kind: activity.kind,
      detail: activity.detail,
      at: activity.at,
      deliverableId: activity.deliverableId,
      deliverableTitle: deliverables.title,
      memberName: members.name,
    })
    .from(activity)
    .innerJoin(deliverables, eq(activity.deliverableId, deliverables.id))
    .innerJoin(members, eq(activity.memberId, members.id))
    .where(gt(activity.at, cutoff))
    .orderBy(desc(activity.at));

  // Longest-waiting first — this is the chase list.
  const waiting = await selectDeliverables(db).where(eq(deliverables.status, 'waiting')).orderBy(statusSince);
  const blocked = await selectDeliverables(db).where(eq(deliverables.status, 'blocked')).orderBy(statusSince);

  const [monday, sunday] = weekBounds(today());
  // Includes planned items due this week — they show up flagged "needs owner".
  const dueThisWeek = await selectDeliverables(db)
    .where(
      and(ne(deliverables.status, 'done'), gte(deliverables.dueDate, monday), lte(deliverables.dueDate, sunday))
    )
    .orderBy(deliverables.dueDate);
  const overdue = await selectDeliverables(db)
    .where(and(ne(deliverables.status, 'done'), isNotNull(deliverables.dueDate), lt(deliverables.dueDate, today())))
    .orderBy(deliverables.dueDate);

  const actionItems = await selectDeliverables(db).where(eq(deliverables.meetingId, meetingId));

  return c.json({
    meeting,
    prevMeetingDate: prev?.date ?? null,
    since,
    waiting,
    blocked,
    dueThisWeek,
    overdue,
    actionItems,
  });
});

// --- static assets (SPA) ----------------------------------------------

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw as never) as unknown as Response);

export default app;
