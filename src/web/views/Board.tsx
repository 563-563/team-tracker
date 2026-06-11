import { useRef, useState } from 'react';
import { api } from '../api';
import type { Bootstrap, Deliverable, Status } from '../../shared/types';
import { KIND_LABELS, KIND_OPTIONS, STATUS_LABELS } from '../../shared/types';
import ColorSelect from './ColorSelect';
import {
  changeStatus,
  clientOf,
  createClientPrompt,
  daysIn,
  fmtDate,
  isOverdue,
  needsOwner,
  ownerOf,
  patchDeliverable,
  todayStr,
} from '../util';
import EditModal from './EditModal';

const DONE_CUTOFF_DAYS = 14;

// The board tracks committed deliverables only — forecast (planned) lives in
// the client view and on the timeline.
const BOARD_STATUSES: Status[] = ['todo', 'in_progress', 'waiting', 'blocked', 'done'];

function doneRecently(d: Deliverable) {
  return d.status === 'done' && !!d.completedAt && Date.now() - new Date(d.completedAt).getTime() < DONE_CUTOFF_DAYS * 864e5;
}

/** Flat row used by the list view, meeting mode and client view. */
export function Row({ d, data, refresh }: { d: Deliverable; data: Bootstrap; refresh: () => void }) {
  const owner = ownerOf(data, d);
  const client = clientOf(data, d);
  const [editing, setEditing] = useState(false);

  async function patch(body: Record<string, unknown>) {
    await patchDeliverable(d.id, body);
    refresh();
  }

  async function onStatus(s: Status) {
    if (await changeStatus(data, d, s)) refresh();
  }

  return (
    <div className={`row ${d.status === 'done' ? 'row-done' : ''}`}>
      <select
        className={`pill pill-${d.status}`}
        value={d.status}
        onChange={(e) => onStatus(e.target.value as Status)}
        title="Change status"
      >
        {(d.status === 'planned' ? (['planned', ...BOARD_STATUSES] as Status[]) : BOARD_STATUSES).map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <span className="row-title clickable" onClick={() => setEditing(true)} title={d.notes || 'Click to edit'}>
        {d.title}
        {(d.status === 'waiting' || d.status === 'blocked') && d.statusNote && (
          <span className={`status-note note-${d.status}`}>
            {' '}
            — {d.statusNote} <span className="days-badge">{daysIn(d)}d</span>
          </span>
        )}
        {needsOwner(d) && <span className="needs-owner"> needs owner</span>}
      </span>
      {d.kind !== 'other' && <span className="kind-tag">{d.kind}</span>}
      {client && (
        <span className="chip" style={{ borderColor: client.color, color: client.color }}>
          {client.name}
        </span>
      )}
      <ColorSelect
        compact
        ariaLabel="Owner"
        value={d.ownerId == null ? '' : String(d.ownerId)}
        options={[
          ...(d.status === 'planned' ? [{ value: '', label: 'Unassigned' }] : []),
          ...data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color })),
        ]}
        onChange={(v) => patch({ ownerId: v ? Number(v) : null })}
      />
      <input
        type="date"
        className={`due ${isOverdue(d) ? 'overdue' : ''}`}
        value={d.dueDate ?? ''}
        onChange={(e) => patch({ dueDate: e.target.value || null })}
      />
      <button className="icon-btn" title="Edit" onClick={() => setEditing(true)}>
        ✎
      </button>
      {editing && <EditModal d={d} data={data} refresh={refresh} onClose={() => setEditing(false)} />}
    </div>
  );
}

function Card({
  d,
  data,
  refresh,
  onDragStart,
  onDropOnMe,
  onDragOverMe,
  onDragEnd,
}: {
  d: Deliverable;
  data: Bootstrap;
  refresh: () => void;
  onDragStart: () => void;
  onDropOnMe: (e: React.DragEvent) => void;
  onDragOverMe: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}) {
  const owner = ownerOf(data, d);
  const client = clientOf(data, d);
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div
        className={`card st-${d.status}`}
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragOver={onDragOverMe}
        onDrop={onDropOnMe}
        onClick={() => setEditing(true)}
        title={d.notes || 'Click to edit · drag to move'}
      >
        <div className="card-title">{d.title}</div>
        {d.notes && <div className="card-details">{d.notes}</div>}
        {(d.status === 'waiting' || d.status === 'blocked') && d.statusNote && (
          <div className={`card-note note-${d.status}`}>
            {d.statusNote} <span className="days-badge">{daysIn(d)}d</span>
          </div>
        )}
        <div className="card-meta">
          {d.kind !== 'other' && <span className="kind-tag">{d.kind}</span>}
          {client && (
            <span className="chip" style={{ borderColor: client.color, color: client.color }}>
              {client.name}
            </span>
          )}
          {d.dueDate && <span className={`card-due ${isOverdue(d) ? 'overdue-text' : ''}`}>{fmtDate(d.dueDate)}</span>}
          <span className="spacer" />
          {owner ? (
            <span className="avatar avatar-sm" style={{ background: owner.color }} title={owner.name}>
              {owner.name[0]?.toUpperCase()}
            </span>
          ) : (
            <span className="needs-owner">needs owner</span>
          )}
        </div>
      </div>
      {editing && <EditModal d={d} data={data} refresh={refresh} onClose={() => setEditing(false)} />}
    </>
  );
}

export default function Board({ data, refresh }: { data: Bootstrap; refresh: () => void }) {
  const [mode, setMode] = useState<'board' | 'list'>('board');
  const [groupBy, setGroupBy] = useState<'client' | 'owner' | 'status'>('client');
  const [showDone, setShowDone] = useState(false);

  // new-deliverable form — board items are committed work, so an owner is required
  const [title, setTitle] = useState('');
  const [ownerId, setOwnerId] = useState<string>(String(data.me.id));
  const [clientId, setClientId] = useState<string>('');
  const [dueDate, setDueDate] = useState('');

  const dragId = useRef<number | null>(null);
  // Where the dragged card would land: before a specific card, or at a column's end.
  const [dropTarget, setDropTarget] = useState<{ status: Status; beforeId: number | null } | null>(null);

  // Filters — '' means All. Client: 'none' = Internal; client/owner hold ids as strings.
  const [kindF, setKindF] = useState('');
  const [clientF, setClientF] = useState('');
  const [ownerF, setOwnerF] = useState('');

  const visible = data.deliverables.filter(
    (d) =>
      d.status !== 'planned' &&
      (d.status !== 'done' || doneRecently(d)) &&
      (!kindF || d.kind === kindF) &&
      (!clientF || (clientF === 'none' ? d.clientId == null : d.clientId === Number(clientF))) &&
      (!ownerF || d.ownerId === Number(ownerF))
  );

  const filterRow = (
    label: string,
    current: string,
    set: (v: string) => void,
    opts: { value: string; label: string; color?: string }[]
  ) => (
    <div className="filterbar-row">
      <span className="filterbar-label">{label}</span>
      <button type="button" className={`fbtn ${current === '' ? 'fbtn-active' : ''}`} onClick={() => set('')}>
        All
      </button>
      {opts.map((o) => (
        <button
          type="button"
          key={o.value}
          className={`fbtn ${current === o.value ? 'fbtn-active' : ''}`}
          onClick={() => set(current === o.value ? '' : o.value)}
        >
          {o.color && <span className="dot" style={{ background: o.color }} />}
          {o.label}
        </button>
      ))}
    </div>
  );

  const filterBar = (
    <div className="filterbar">
      {filterRow(
        'Kind',
        kindF,
        setKindF,
        KIND_OPTIONS.map((k) => ({ value: k, label: KIND_LABELS[k] }))
      )}
      {filterRow('Client', clientF, setClientF, [
        ...data.clients.filter((c) => c.active).map((c) => ({ value: String(c.id), label: c.name, color: c.color })),
        { value: 'none', label: 'Internal' },
      ])}
      {filterRow(
        'Owner',
        ownerF,
        setOwnerF,
        data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color }))
      )}
    </div>
  );

  function setTarget(status: Status, beforeId: number | null) {
    setDropTarget((prev) => (prev && prev.status === status && prev.beforeId === beforeId ? prev : { status, beforeId }));
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await api('/api/deliverables', {
      method: 'POST',
      body: JSON.stringify({
        title,
        ownerId: Number(ownerId),
        clientId: clientId ? Number(clientId) : null,
        status: 'todo',
        dueDate: dueDate || undefined,
      }),
    });
    setTitle('');
    setDueDate('');
    refresh();
  }

  async function onClientSelect(v: string) {
    if (v === '__new') {
      const client = await createClientPrompt();
      if (client) {
        setClientId(String(client.id));
        refresh();
      }
      return;
    }
    setClientId(v);
  }

  function columnItems(s: Status, excludeId?: number) {
    return visible.filter((x) => x.status === s && x.id !== excludeId).sort((a, b) => a.position - b.position);
  }

  // Drop on a column's empty space: move to the end (changing status if needed).
  async function dropOn(s: Status) {
    setDropTarget(null);
    const d = visible.find((x) => x.id === dragId.current);
    dragId.current = null;
    if (!d) return;
    const col = columnItems(s, d.id);
    const newPos = col.length ? col[col.length - 1].position + 10 : d.position;
    if (d.status !== s) {
      if (await changeStatus(data, d, s, { position: newPos })) refresh();
    } else if (newPos !== d.position) {
      await patchDeliverable(d.id, { position: newPos });
      refresh();
    }
  }

  // Drop on a card: insert just above it (changing status if needed).
  async function dropOnCard(target: Deliverable, e: React.DragEvent) {
    e.stopPropagation();
    setDropTarget(null);
    const d = visible.find((x) => x.id === dragId.current);
    dragId.current = null;
    if (!d || d.id === target.id) return;
    const col = columnItems(target.status, d.id);
    const idx = col.findIndex((x) => x.id === target.id);
    const prevPos = idx > 0 ? col[idx - 1].position : target.position - 20;
    const newPos = (prevPos + target.position) / 2;
    if (d.status !== target.status) {
      if (await changeStatus(data, d, target.status, { position: newPos })) refresh();
    } else {
      await patchDeliverable(d.id, { position: newPos });
      refresh();
    }
  }

  const newForm = (
    <form className="new-form" onSubmit={create}>
      <input
        className="new-title"
        placeholder="New deliverable — what's the outcome?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <ColorSelect
        ariaLabel="Owner"
        value={ownerId}
        options={data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color }))}
        onChange={setOwnerId}
      />
      <ColorSelect
        ariaLabel="Client"
        value={clientId}
        options={[
          { value: '', label: 'Internal' },
          ...data.clients.filter((c) => c.active).map((c) => ({ value: String(c.id), label: c.name, color: c.color })),
          { value: '__new', label: '+ New client…' },
        ]}
        onChange={onClientSelect}
      />
      <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      <button type="submit" disabled={!title.trim()}>
        Add
      </button>
    </form>
  );

  if (mode === 'list') {
    const open = visible.filter((d) => d.status !== 'done');
    const done = visible.filter((d) => d.status === 'done');
    const groups =
      groupBy === 'owner'
        ? data.members
            .map((m) => ({ key: `m${m.id}`, label: m.name, color: m.color as string | undefined, items: open.filter((d) => d.ownerId === m.id) }))
            .filter((g) => g.items.length > 0)
        : groupBy === 'client'
          ? [...data.clients.map((c) => ({ key: `c${c.id}`, label: c.name, color: c.color as string | undefined, items: open.filter((d) => d.clientId === c.id) })), { key: 'c-none', label: 'Internal', color: undefined as string | undefined, items: open.filter((d) => d.clientId == null) }].filter((g) => g.items.length > 0)
          : (['blocked', 'waiting', 'in_progress', 'todo'] as Status[])
              .map((s) => ({ key: s, label: STATUS_LABELS[s], color: undefined as string | undefined, items: open.filter((d) => d.status === s) }))
              .filter((g) => g.items.length > 0);

    return (
      <main className="page">
        {filterBar}
        {newForm}
        <div className="toolbar">
          <span className="muted">{open.length} open</span>
          <span className="spacer" />
          <label className="muted">
            Group by{' '}
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}>
              <option value="client">client</option>
              <option value="owner">owner</option>
              <option value="status">status</option>
            </select>
          </label>
          <button className="toggle-btn" onClick={() => setMode('board')}>
            Board view
          </button>
        </div>
        {groups.map((g) => (
          <section key={g.key} className="group">
            <h2>
              {g.color && <span className="dot" style={{ background: g.color }} />}
              {g.label} <span className="muted">({g.items.length})</span>
            </h2>
            {g.items.map((d) => (
              <Row key={d.id} d={d} data={data} refresh={refresh} />
            ))}
          </section>
        ))}
        {done.length > 0 && (
          <section className="group">
            <h2 className="clickable" onClick={() => setShowDone(!showDone)}>
              {showDone ? '▾' : '▸'} Recently completed <span className="muted">({done.length})</span>
            </h2>
            {showDone && done.map((d) => <Row key={d.id} d={d} data={data} refresh={refresh} />)}
          </section>
        )}
      </main>
    );
  }

  return (
    <main className="page page-wide">
      {filterBar}
      {newForm}
      <div className="toolbar">
        <span className="muted">{visible.filter((d) => d.status !== 'done').length} active</span>
        <span className="spacer" />
        <button className="toggle-btn" onClick={() => setMode('list')}>
          List view
        </button>
      </div>
      <div className="board">
        {BOARD_STATUSES.map((s) => {
          const items = columnItems(s);
          return (
            <div
              key={s}
              className={`col col-${s}`}
              onDragOver={(e) => {
                e.preventDefault();
                setTarget(s, null);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget(null);
              }}
              onDrop={() => dropOn(s)}
            >
              <h3>
                {STATUS_LABELS[s]} <span className="muted">({items.length})</span>
              </h3>
              {items.map((d) => (
                <div key={d.id}>
                  {dropTarget?.status === s && dropTarget.beforeId === d.id && <div className="drop-bar" />}
                  <Card
                    d={d}
                    data={data}
                    refresh={refresh}
                    onDragStart={() => (dragId.current = d.id)}
                    onDragEnd={() => setDropTarget(null)}
                    onDragOverMe={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTarget(s, d.id);
                    }}
                    onDropOnMe={(e) => dropOnCard(d, e)}
                  />
                </div>
              ))}
              {dropTarget?.status === s && dropTarget.beforeId === null && <div className="drop-bar" />}
            </div>
          );
        })}
      </div>
      <p className="muted hint">
        Click a card to edit it; drag between columns to change status (<em>waiting</em>/<em>blocked</em> ask for a
        note); drop onto a card to reorder within the column. Forecast lives in the client view. Today is{' '}
        {fmtDate(todayStr())}.
      </p>
    </main>
  );
}
