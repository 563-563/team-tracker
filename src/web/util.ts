import { api } from './api';
import type { Bootstrap, Client, Deliverable, Member, Status } from '../shared/types';

export const todayStr = () => new Date().toISOString().slice(0, 10);

export function fmtDate(date: string | null) {
  if (!date) return '';
  const dt = new Date(date.length > 10 ? date : date + 'T00:00:00');
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function isOverdue(d: Deliverable) {
  return d.status !== 'done' && !!d.dueDate && d.dueDate < todayStr();
}

/** Whole days the item has spent in its current status. */
export function daysIn(d: Deliverable) {
  return Math.max(0, Math.floor((Date.now() - new Date(d.statusSince).getTime()) / 864e5));
}

export const ownerOf = (data: Bootstrap, d: Deliverable): Member | undefined =>
  data.members.find((m) => m.id === d.ownerId);
export const clientOf = (data: Bootstrap, d: Deliverable): Client | undefined =>
  data.clients.find((c) => c.id === d.clientId);

export const needsOwner = (d: Deliverable) => d.ownerId == null && d.status !== 'done';

export async function patchDeliverable(id: number, body: Record<string, unknown>) {
  await api(`/api/deliverables/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}

/**
 * Status change with the design's guardrails: waiting/blocked demand a note,
 * leaving planned demands an owner. Returns true if the change was applied.
 * `extra` is merged into the PATCH body (e.g. a board position).
 */
export async function changeStatus(
  data: Bootstrap,
  d: Deliverable,
  s: Status,
  extra: Record<string, unknown> = {}
): Promise<boolean> {
  if (s === d.status) return false;
  const body: Record<string, unknown> = { status: s, ...extra };
  if (s === 'waiting' || s === 'blocked') {
    const note = window.prompt(s === 'waiting' ? 'Waiting on whom/what?' : 'Blocked on what?', d.statusNote || '');
    if (note === null || !note.trim()) return false;
    body.statusNote = note.trim();
  }
  if (d.status === 'planned' && s !== 'planned' && d.ownerId == null) {
    const name = window.prompt(`Owner? (${data.members.map((m) => m.name).join(', ')})`, data.me.name);
    if (name === null) return false;
    const m = data.members.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
    if (!m) {
      window.alert('No member with that name — pick an owner to promote a planned item.');
      return false;
    }
    body.ownerId = m.id;
  }
  await patchDeliverable(d.id, body);
  return true;
}

/** Prompt for a name and create (or find) a client. */
export async function createClientPrompt(): Promise<Client | null> {
  const name = window.prompt('New client name?');
  if (!name?.trim()) return null;
  const { client } = await api<{ client: Client }>('/api/clients', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return client;
}
