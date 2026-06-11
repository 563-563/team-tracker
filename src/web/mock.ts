// In-browser mock API for the GitHub Pages demo build (VITE_DEMO=1).
// Mirrors the Worker API over an in-memory store seeded from demoData,
// persisted per-visitor in localStorage. Any passcode logs in.
import { ApiError } from './api';
import {
  DEMO_MEMBERS,
  DEMO_CLIENTS,
  DEMO_MEETINGS,
  DEMO_DELIVERABLES,
  DEMO_ACTIVITY,
  DEMO_NOTES,
  DEMO_TOPICS,
} from '../shared/demoData';

const LS_KEY = 'team-tracker-demo-v1';
const PALETTE = ['#9B2C2C', '#A9781F', '#3A7D44', '#3E6B8D', '#6B4F8C', '#2F7A78', '#A14E76', '#5C6B3C', '#8A5A3B', '#4E5D8C', '#B0622F'];
const KINDS = ['editorial', 'graphics', 'video', 'newsletter', 'livestream', 'social', 'other'];
const STATUSES = ['planned', 'todo', 'in_progress', 'waiting', 'blocked', 'done'];

type Rec = Record<string, any>;

interface State {
  meId: number | null;
  nextId: number;
  members: Rec[];
  clients: Rec[];
  meetings: Rec[];
  deliverables: Rec[];
  activity: Rec[];
  notes: Rec[];
  topics: Rec[];
}

function freshState(): State {
  let nid = 1000;
  return {
    meId: null,
    nextId: nid,
    members: structuredClone(DEMO_MEMBERS),
    clients: structuredClone(DEMO_CLIENTS),
    meetings: structuredClone(DEMO_MEETINGS) as Rec[],
    deliverables: structuredClone(DEMO_DELIVERABLES),
    activity: DEMO_ACTIVITY.map(([deliverableId, memberId, kind, detail, at], i) => ({ id: i + 1, deliverableId, memberId, kind, detail, at })),
    notes: DEMO_NOTES.map(([deliverableId, memberId, body, at], i) => ({ id: i + 1, deliverableId, memberId, body, at })),
    topics: DEMO_TOPICS.map(([id, title, notes, memberId, clientId, status, deliverableId, createdAt, updatedAt]) => ({ id, title, notes, memberId, clientId, status, deliverableId, createdAt, updatedAt })),
  };
}

function load(): State {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* corrupted state → reseed */
  }
  return freshState();
}

const state = load();

function save() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    /* quota — demo keeps working in memory */
  }
}

const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const id = () => ++state.nextId;
const err = (status: number, message: string): never => {
  throw new ApiError(status, message);
};

function statusSince(d: Rec) {
  const changes = state.activity.filter((a) => a.deliverableId === d.id && a.kind === 'status_changed').map((a) => a.at);
  return changes.length ? changes.sort().at(-1)! : d.createdAt;
}
const withSince = (d: Rec): Rec => ({ ...d, statusSince: statusSince(d) });

function log(deliverableId: number, kind: string, detail: string, at: string) {
  state.activity.push({ id: id(), deliverableId, memberId: state.meId, kind, detail, at });
}

function weekBounds(day: string): [string, string] {
  const dt = new Date(day + 'T00:00:00Z');
  const dow = (dt.getUTCDay() + 6) % 7;
  const mon = new Date(dt);
  mon.setUTCDate(dt.getUTCDate() - dow);
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);
  return [mon.toISOString().slice(0, 10), sun.toISOString().slice(0, 10)];
}

function patchDeliverable(d: Rec, b: Rec) {
  const t = now();
  const nextOwnerId = 'ownerId' in b ? (b.ownerId ?? null) : d.ownerId;
  const nextStatus = b.status && b.status !== d.status ? b.status : d.status;
  if (nextStatus !== 'planned' && !nextOwnerId) err(400, 'owner required: only planned items can be unassigned');

  if ('ownerId' in b && nextOwnerId !== d.ownerId) {
    const nameOf = (mid: number | null) => (mid == null ? 'unassigned' : (state.members.find((m) => m.id === mid)?.name ?? `#${mid}`));
    log(d.id, 'owner_changed', `${nameOf(d.ownerId)} → ${nameOf(nextOwnerId)}`, t);
    d.ownerId = nextOwnerId;
  }
  if (b.status && b.status !== d.status) {
    if (!STATUSES.includes(b.status)) err(400, 'invalid status');
    const note = (b.statusNote ?? '').trim();
    if ((b.status === 'waiting' || b.status === 'blocked') && !note) {
      err(400, b.status === 'waiting' ? 'waiting on what/whom? (statusNote required)' : 'blocked on what? (statusNote required)');
    }
    log(d.id, 'status_changed', `${d.status} → ${b.status}${note ? ` (${note})` : ''}`, t);
    d.status = b.status;
    d.statusNote = b.status === 'waiting' || b.status === 'blocked' ? note : '';
    d.completedAt = b.status === 'done' ? t : null;
  } else if (b.statusNote !== undefined && (d.status === 'waiting' || d.status === 'blocked') && b.statusNote !== d.statusNote) {
    d.statusNote = b.statusNote;
    log(d.id, 'edited', `${d.status} note updated`, t);
  }
  if ('clientId' in b && (b.clientId ?? null) !== d.clientId) {
    d.clientId = b.clientId ?? null;
    log(d.id, 'edited', 'client changed', t);
  }
  if (typeof b.kind === 'string' && KINDS.includes(b.kind) && b.kind !== d.kind) {
    log(d.id, 'edited', `kind: ${d.kind} → ${b.kind}`, t);
    d.kind = b.kind;
  }
  if ('dueDate' in b && (b.dueDate || null) !== d.dueDate) {
    log(d.id, 'due_changed', `${d.dueDate ?? '—'} → ${b.dueDate || '—'}`, t);
    d.dueDate = b.dueDate || null;
  }
  if (typeof b.title === 'string' && b.title.trim() && b.title.trim() !== d.title) {
    log(d.id, 'edited', `title: "${d.title}" → "${b.title.trim()}"`, t);
    d.title = b.title.trim();
  }
  if (typeof b.notes === 'string' && b.notes !== d.notes) {
    d.notes = b.notes;
    log(d.id, 'edited', 'notes updated', t);
  }
  if (typeof b.position === 'number') d.position = b.position;
  d.updatedAt = t;
}

export async function mockApi(path: string, opts: RequestInit = {}): Promise<unknown> {
  const method = (opts.method ?? 'GET').toUpperCase();
  const body: Rec = opts.body ? JSON.parse(opts.body as string) : {};
  const url = new URL(path, 'http://demo');
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const route = parts.slice(1);
  const result = handle(method, route, url.searchParams, body);
  save();
  return result;
}

function handle(method: string, r: string[], q: URLSearchParams, b: Rec): unknown {
  // --- auth ---
  if (method === 'POST' && r[0] === 'auth') {
    const name = (b.name ?? '').trim();
    if (!b.passcode || !name) err(400, 'passcode and name required');
    let member = state.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
    if (!member) {
      member = { id: id(), name, color: PALETTE[state.members.length % PALETTE.length], active: true };
      state.members.push(member);
    }
    state.meId = member.id;
    return { member };
  }
  if (method === 'POST' && r[0] === 'logout') {
    state.meId = null;
    return { ok: true };
  }
  if (state.meId == null) err(401, 'unauthorized');

  // --- bootstrap ---
  if (method === 'GET' && r[0] === 'bootstrap') {
    const me = state.members.find((m) => m.id === state.meId) ?? err(401, 'unauthorized');
    return {
      me,
      members: state.members.filter((m) => m.active).sort((a, b2) => a.name.localeCompare(b2.name)),
      clients: [...state.clients].sort((a, b2) => a.name.localeCompare(b2.name)),
      deliverables: state.deliverables.map(withSince).sort((a, b2) => (a.dueDate ?? '9999').localeCompare(b2.dueDate ?? '9999')),
      topics: [...state.topics].sort((a, b2) => b2.createdAt.localeCompare(a.createdAt)),
      meetingTitles: [...new Set(state.meetings.map((m) => m.title))],
    };
  }

  // --- clients ---
  if (r[0] === 'clients') {
    if (method === 'POST') {
      const name = (b.name ?? '').trim();
      if (!name) err(400, 'name required');
      const existing = state.clients.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (existing) return { client: existing };
      const client = { id: id(), name, color: PALETTE[(state.clients.length + 3) % PALETTE.length], notes: b.notes ?? '', startMonth: null, active: true };
      state.clients.push(client);
      return { client };
    }
    const client = state.clients.find((c) => c.id === Number(r[1])) ?? err(404, 'not found');
    if (method === 'PATCH') {
      if (typeof b.name === 'string' && b.name.trim()) client.name = b.name.trim();
      if (typeof b.notes === 'string') client.notes = b.notes;
      if (typeof b.active === 'boolean') client.active = b.active;
      if ('startMonth' in b) {
        if (b.startMonth != null && !/^\d{4}-\d{2}$/.test(b.startMonth)) err(400, 'startMonth must be YYYY-MM');
        client.startMonth = b.startMonth || null;
      }
      return { client };
    }
    if (method === 'DELETE') {
      state.deliverables.forEach((d) => {
        if (d.clientId === client.id) d.clientId = null;
      });
      state.clients = state.clients.filter((c) => c.id !== client.id);
      return { ok: true };
    }
  }

  // --- deliverables ---
  if (r[0] === 'deliverables') {
    if (method === 'POST' && r.length === 1) {
      if (!b.title?.trim()) err(400, 'title required');
      const status = b.status === 'planned' ? 'planned' : 'todo';
      if (status !== 'planned' && !b.ownerId) err(400, 'ownerId required (only planned items can be unassigned)');
      const t = now();
      const maxPos = Math.max(0, ...state.deliverables.map((d) => d.position));
      const item = {
        id: id(),
        title: b.title.trim(),
        notes: b.notes ?? '',
        ownerId: b.ownerId ?? null,
        clientId: b.clientId ?? null,
        status,
        statusNote: '',
        kind: b.kind && KINDS.includes(b.kind) ? b.kind : 'other',
        dueDate: b.dueDate || null,
        meetingId: b.meetingId ?? null,
        createdAt: t,
        updatedAt: t,
        completedAt: null,
        position: maxPos + 10,
      };
      state.deliverables.push(item);
      log(item.id, 'created', '', t);
      return { deliverable: withSince(item) };
    }
    const d = state.deliverables.find((x) => x.id === Number(r[1])) ?? err(404, 'not found');
    if (r[2] === 'notes') {
      if (method === 'GET') {
        return {
          notes: state.notes
            .filter((n) => n.deliverableId === d.id)
            .sort((a, b2) => b2.at.localeCompare(a.at))
            .map((n) => ({ ...n, memberName: state.members.find((m) => m.id === n.memberId)?.name ?? '' })),
        };
      }
      if (method === 'POST') {
        const text = (b.body ?? '').trim();
        if (!text) err(400, 'note body required');
        const note = { id: id(), deliverableId: d.id, memberId: state.meId, body: text, at: now() };
        state.notes.push(note);
        log(d.id, 'note', text.length > 120 ? text.slice(0, 117) + '…' : text, note.at);
        return { note: { ...note, memberName: state.members.find((m) => m.id === state.meId)?.name ?? '' } };
      }
    }
    if (method === 'PATCH') {
      patchDeliverable(d, b);
      return { deliverable: withSince(d) };
    }
    if (method === 'DELETE') {
      state.activity = state.activity.filter((a) => a.deliverableId !== d.id);
      state.notes = state.notes.filter((n) => n.deliverableId !== d.id);
      state.deliverables = state.deliverables.filter((x) => x.id !== d.id);
      return { ok: true };
    }
  }

  // --- meetings ---
  if (r[0] === 'meetings') {
    if (method === 'POST') {
      const title = (b.title ?? '').trim();
      if (!title) err(400, 'title required');
      let meeting = state.meetings.find((m) => m.title === title && m.date === today());
      if (!meeting) {
        meeting = { id: id(), title, date: today(), notes: '', createdAt: now() };
        state.meetings.push(meeting);
      }
      return { meeting };
    }
    if (method === 'PATCH') {
      const meeting = state.meetings.find((m) => m.id === Number(r[1])) ?? err(404, 'not found');
      if (typeof b.notes === 'string') meeting.notes = b.notes;
      return { meeting };
    }
    if (method === 'GET') {
      return {
        meetings: [...state.meetings]
          .sort((a, b2) => b2.date.localeCompare(a.date) || b2.createdAt.localeCompare(a.createdAt))
          .map((m) => ({ ...m, actionItems: state.deliverables.filter((d) => d.meetingId === m.id).map(withSince) })),
      };
    }
  }

  // --- meeting mode ---
  if (method === 'GET' && r[0] === 'meeting-mode') {
    const meeting = state.meetings.find((m) => m.id === Number(q.get('meetingId'))) ?? err(404, 'meeting not found');
    const prev = state.meetings
      .filter((m) => m.title === meeting.title && m.date < meeting.date)
      .sort((a, b2) => b2.date.localeCompare(a.date))[0];
    const cutoff = prev ? prev.createdAt : new Date(Date.now() - 7 * 864e5).toISOString();
    const since = state.activity
      .filter((a) => a.at > cutoff)
      .sort((a, b2) => b2.at.localeCompare(a.at))
      .map((a) => ({
        ...a,
        deliverableTitle: state.deliverables.find((d) => d.id === a.deliverableId)?.title ?? '',
        memberName: state.members.find((m) => m.id === a.memberId)?.name ?? '',
      }))
      .filter((a) => a.deliverableTitle);
    const bySince = (a: Rec, b2: Rec) => a.statusSince.localeCompare(b2.statusSince);
    const waiting = state.deliverables.filter((d) => d.status === 'waiting').map(withSince).sort(bySince);
    const blocked = state.deliverables.filter((d) => d.status === 'blocked').map(withSince).sort(bySince);
    const [monday, sunday] = weekBounds(today());
    const dueThisWeek = state.deliverables
      .filter((d) => d.status !== 'done' && d.dueDate && d.dueDate >= monday && d.dueDate <= sunday)
      .map(withSince)
      .sort((a, b2) => a.dueDate.localeCompare(b2.dueDate));
    const overdue = state.deliverables
      .filter((d) => d.status !== 'done' && d.dueDate && d.dueDate < today())
      .map(withSince)
      .sort((a, b2) => a.dueDate.localeCompare(b2.dueDate));
    const actionItems = state.deliverables.filter((d) => d.meetingId === meeting.id).map(withSince);
    return { meeting, prevMeetingDate: prev?.date ?? null, since, waiting, blocked, dueThisWeek, overdue, actionItems };
  }

  // --- topics ---
  if (r[0] === 'topics') {
    if (method === 'POST') {
      if (!b.title?.trim()) err(400, 'title required');
      const t = now();
      const topic = { id: id(), title: b.title.trim(), notes: b.notes ?? '', memberId: state.meId, clientId: b.clientId ?? null, status: 'open', deliverableId: null, createdAt: t, updatedAt: t };
      state.topics.push(topic);
      return { topic };
    }
    const topic = state.topics.find((t) => t.id === Number(r[1])) ?? err(404, 'not found');
    if (method === 'PATCH') {
      if (typeof b.title === 'string' && b.title.trim()) topic.title = b.title.trim();
      if (typeof b.notes === 'string') topic.notes = b.notes;
      if ('clientId' in b) topic.clientId = b.clientId ?? null;
      if (b.status) {
        if (!['open', 'promoted', 'dropped'].includes(b.status)) err(400, 'invalid status');
        topic.status = b.status;
      }
      if ('deliverableId' in b) topic.deliverableId = b.deliverableId ?? null;
      topic.updatedAt = now();
      return { topic };
    }
    if (method === 'DELETE') {
      state.topics = state.topics.filter((t) => t.id !== topic.id);
      return { ok: true };
    }
  }

  return err(404, `no mock for ${method} /${r.join('/')}`);
}
