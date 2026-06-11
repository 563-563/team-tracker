import { useState } from 'react';
import { api } from '../api';
import type { Bootstrap, Deliverable, Topic } from '../../shared/types';
import { createClientPrompt } from '../util';
import ColorSelect from './ColorSelect';

function ageDays(t: Topic) {
  return Math.max(0, Math.floor((Date.now() - new Date(t.createdAt).getTime()) / 864e5));
}

export default function Research({ data, refresh }: { data: Bootstrap; refresh: () => void }) {
  // quick-add form
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');

  // expanded topic state
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [promoteOwner, setPromoteOwner] = useState('');
  const [promoteDue, setPromoteDue] = useState('');
  const [showClosed, setShowClosed] = useState(false);

  const open = data.topics
    .filter((t) => t.status === 'open')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const closed = data.topics
    .filter((t) => t.status !== 'open')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const memberOf = (id: number | null) => data.members.find((m) => m.id === id);
  const clientOfId = (id: number | null) => data.clients.find((c) => c.id === id);

  function expand(t: Topic) {
    if (expandedId === t.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(t.id);
    setNotesDraft(t.notes);
    setPromoteOwner(String(data.me.id));
    setPromoteDue('');
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await api('/api/topics', {
      method: 'POST',
      body: JSON.stringify({ title, clientId: clientId ? Number(clientId) : null }),
    });
    setTitle('');
    refresh();
  }

  async function onClientSelect(v: string) {
    if (v === '__new') {
      const c = await createClientPrompt();
      if (c) {
        setClientId(String(c.id));
        refresh();
      }
      return;
    }
    setClientId(v);
  }

  async function saveNotes(t: Topic) {
    if (notesDraft !== t.notes) {
      await api(`/api/topics/${t.id}`, { method: 'PATCH', body: JSON.stringify({ notes: notesDraft }) });
      refresh();
    }
  }

  async function editTitle(t: Topic) {
    const v = window.prompt('Edit topic', t.title);
    if (v && v.trim() && v.trim() !== t.title) {
      await api(`/api/topics/${t.id}`, { method: 'PATCH', body: JSON.stringify({ title: v }) });
      refresh();
    }
  }

  async function setStatus(t: Topic, status: string) {
    await api(`/api/topics/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setExpandedId(null);
    refresh();
  }

  async function remove(t: Topic) {
    if (!window.confirm(`Delete topic "${t.title}"?`)) return;
    await api(`/api/topics/${t.id}`, { method: 'DELETE' });
    refresh();
  }

  // Promote: the topic becomes a real deliverable. With an owner it lands on the
  // board as todo; "Unassigned" (client topics only) lands in the client's forecast.
  async function promote(t: Topic) {
    const { deliverable } = await api<{ deliverable: Deliverable }>('/api/deliverables', {
      method: 'POST',
      body: JSON.stringify({
        title: t.title,
        notes: notesDraft,
        clientId: t.clientId,
        kind: 'editorial',
        ownerId: promoteOwner ? Number(promoteOwner) : null,
        status: promoteOwner ? 'todo' : 'planned',
        dueDate: promoteDue || undefined,
      }),
    });
    await api(`/api/topics/${t.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'promoted', deliverableId: deliverable.id, notes: notesDraft }),
    });
    setExpandedId(null);
    refresh();
  }

  const topicRow = (t: Topic) => {
    const proposer = memberOf(t.memberId);
    const client = clientOfId(t.clientId);
    const isOpen = expandedId === t.id;
    return (
      <div key={t.id}>
        <div className={`row topic-row ${isOpen ? 'topic-open' : ''}`} onClick={() => expand(t)}>
          {proposer ? (
            <span className="avatar avatar-sm" style={{ background: proposer.color }} title={`Proposed by ${proposer.name}`}>
              {proposer.name[0]?.toUpperCase()}
            </span>
          ) : (
            <span className="avatar avatar-sm avatar-empty">?</span>
          )}
          <span className="row-title">
            {t.title}
            {!isOpen && t.notes && <span className="muted topic-preview"> — {t.notes}</span>}
          </span>
          {client && (
            <span className="chip" style={{ borderColor: client.color, color: client.color }}>
              {client.name}
            </span>
          )}
          <span className="days-badge" title={`Proposed ${ageDays(t)} days ago`}>
            {ageDays(t)}d
          </span>
        </div>
        {isOpen && (
          <div className="topic-panel" onClick={(e) => e.stopPropagation()}>
            <textarea
              className="notes"
              rows={3}
              placeholder="Notes — angle, sources, why it matters…"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => saveNotes(t)}
            />
            <div className="topic-actions">
              <span className="muted">Promote to deliverable:</span>
              <ColorSelect
                ariaLabel="Owner"
                value={promoteOwner}
                options={[
                  ...(t.clientId ? [{ value: '', label: 'Unassigned (forecast)' }] : []),
                  ...data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color })),
                ]}
                onChange={setPromoteOwner}
              />
              <input type="date" value={promoteDue} onChange={(e) => setPromoteDue(e.target.value)} />
              <button className="primary-btn" onClick={() => promote(t)}>
                Promote
              </button>
              <span className="spacer" />
              <button className="toggle-btn" onClick={() => editTitle(t)}>
                Rename
              </button>
              <button className="toggle-btn" onClick={() => setStatus(t, 'dropped')}>
                Drop
              </button>
              <button className="danger-btn" onClick={() => remove(t)}>
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="page">
      <form className="new-form" onSubmit={add}>
        <input
          className="new-title"
          placeholder="New research topic — what should we look into?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <ColorSelect
          ariaLabel="Client"
          value={clientId}
          options={[
            { value: '', label: 'General' },
            ...data.clients.filter((c) => c.active).map((c) => ({ value: String(c.id), label: c.name, color: c.color })),
            { value: '__new', label: '+ New client…' },
          ]}
          onChange={onClientSelect}
        />
        <button type="submit" disabled={!title.trim()}>
          Add
        </button>
      </form>

      <div className="toolbar">
        <span className="muted">{open.length} open topics — click one to expand</span>
      </div>

      {open.length === 0 && <p className="muted empty">No open topics. Add the first one above.</p>}
      {open.map(topicRow)}

      {closed.length > 0 && (
        <section className="group closed-topics">
          <h2 className="clickable" onClick={() => setShowClosed(!showClosed)}>
            {showClosed ? '▾' : '▸'} Promoted & dropped <span className="muted">({closed.length})</span>
          </h2>
          {showClosed &&
            closed.map((t) => {
              const d = data.deliverables.find((x) => x.id === t.deliverableId);
              const client = clientOfId(t.clientId);
              return (
                <div key={t.id} className="row row-done">
                  <span className={`pill pill-static ${t.status === 'promoted' ? 'pill-done' : 'pill-todo'}`}>
                    {t.status}
                  </span>
                  <span className="row-title">
                    {t.title}
                    {d && <span className="muted"> → {d.title}</span>}
                  </span>
                  {client && (
                    <span className="chip" style={{ borderColor: client.color, color: client.color }}>
                      {client.name}
                    </span>
                  )}
                  {t.status === 'dropped' && (
                    <button className="toggle-btn btn-sm" onClick={() => setStatus(t, 'open')}>
                      Reopen
                    </button>
                  )}
                  <button className="icon-btn" title="Delete" onClick={() => remove(t)}>
                    ×
                  </button>
                </div>
              );
            })}
        </section>
      )}
    </main>
  );
}
