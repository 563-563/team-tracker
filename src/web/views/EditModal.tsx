import { useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { Bootstrap, Deliverable, DeliverableNote, Kind, Status } from '../../shared/types';
import { KIND_OPTIONS, STATUS_LABELS, STATUS_ORDER } from '../../shared/types';
import { createClientPrompt } from '../util';
import ColorSelect from './ColorSelect';

function fmtNoteDate(at: string) {
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function EditModal({
  d,
  data,
  refresh,
  onClose,
}: {
  d: Deliverable;
  data: Bootstrap;
  refresh: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(d.title);
  const [notes, setNotes] = useState(d.notes);
  const [ownerId, setOwnerId] = useState<string>(d.ownerId == null ? '' : String(d.ownerId));
  const [clientId, setClientId] = useState<string>(d.clientId == null ? '' : String(d.clientId));
  const [status, setStatus] = useState<Status>(d.status);
  const [statusNote, setStatusNote] = useState(d.statusNote);
  const [kind, setKind] = useState<Kind>(d.kind);
  const [dueDate, setDueDate] = useState(d.dueDate ?? '');
  const [busy, setBusy] = useState(false);

  // dated progress notes
  const [noteLog, setNoteLog] = useState<DeliverableNote[] | null>(null);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    api<{ notes: DeliverableNote[] }>(`/api/deliverables/${d.id}/notes`).then((r) => setNoteLog(r.notes));
  }, [d.id]);

  const needsNote = status === 'waiting' || status === 'blocked';
  // planned is only offered if the item is still forecast — promotion is one-way
  const statuses = STATUS_ORDER.filter((s) => s !== 'planned' || d.status === 'planned');

  async function addNote(e?: React.FormEvent) {
    e?.preventDefault();
    if (!newNote.trim()) return;
    const { note } = await api<{ note: DeliverableNote }>(`/api/deliverables/${d.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ body: newNote }),
    });
    setNoteLog([note, ...(noteLog ?? [])]);
    setNewNote('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (status !== 'planned' && !ownerId) {
      window.alert('Pick an owner — only planned items can be unassigned.');
      return;
    }
    if (needsNote && !statusNote.trim()) {
      window.alert(status === 'waiting' ? 'Waiting on whom/what? Add a note.' : 'Blocked on what? Add a note.');
      return;
    }
    setBusy(true);
    try {
      await api(`/api/deliverables/${d.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          notes,
          ownerId: ownerId ? Number(ownerId) : null,
          clientId: clientId ? Number(clientId) : null,
          status,
          statusNote,
          kind,
          dueDate: dueDate || null,
        }),
      });
      refresh();
      onClose();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    await api(`/api/deliverables/${d.id}`, { method: 'DELETE' });
    refresh();
    onClose();
  }

  async function onClientSelect(v: string) {
    if (v === '__new') {
      const c = await createClientPrompt();
      if (c) {
        refresh();
        setClientId(String(c.id));
      }
      return;
    }
    setClientId(v);
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal" onSubmit={save}>
        <h2>Edit deliverable</h2>
        <label className="modal-field">
          Title
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="modal-field">
          Details
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional details…" />
        </label>
        <div className="modal-grid">
          <div className="modal-field">
            Client
            <ColorSelect
              ariaLabel="Client"
              value={clientId}
              options={[
                { value: '', label: 'Internal' },
                ...data.clients
                  .filter((c) => c.active || c.id === d.clientId)
                  .map((c) => ({ value: String(c.id), label: c.name, color: c.color })),
                { value: '__new', label: '+ New client…' },
              ]}
              onChange={onClientSelect}
            />
          </div>
          <div className="modal-field">
            Owner
            <ColorSelect
              ariaLabel="Owner"
              value={ownerId}
              options={[
                ...(status === 'planned'
                  ? [{ value: '', label: 'Unassigned' }]
                  : ownerId === ''
                    ? [{ value: '', label: '— pick an owner —' }]
                    : []),
                ...data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color })),
              ]}
              onChange={setOwnerId}
            />
          </div>
          <label className="modal-field">
            Status
            <select
              className={`pill pill-${status} pill-select`}
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="modal-field">
            Kind
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
              {KIND_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label className="modal-field">
            Due date
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        {needsNote && (
          <label className="modal-field">
            {status === 'waiting' ? 'Waiting on' : 'Blocked on'}
            <input
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder={status === 'waiting' ? 'whom/what are we waiting on?' : 'what are we stuck on?'}
            />
          </label>
        )}

        <div className="modal-field">
          Notes
          <div className="note-add">
            <input
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a note — saved with today's date…"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addNote();
                }
              }}
            />
            <button type="button" className="toggle-btn" disabled={!newNote.trim()} onClick={() => addNote()}>
              Add
            </button>
          </div>
          {noteLog === null ? (
            <p className="muted note-empty">Loading notes…</p>
          ) : noteLog.length === 0 ? (
            <p className="muted note-empty">No notes yet.</p>
          ) : (
            <ul className="note-list">
              {noteLog.map((n) => (
                <li key={n.id} className="note-item">
                  <span className="note-meta">
                    {fmtNoteDate(n.at)} · {n.memberName}
                  </span>
                  {n.body}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="modal-actions">
          <button type="button" className="danger-btn" onClick={remove}>
            Delete
          </button>
          <span className="spacer" />
          <button type="button" className="toggle-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={busy || !title.trim()}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
