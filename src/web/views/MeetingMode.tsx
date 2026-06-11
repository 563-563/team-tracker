import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { Bootstrap, Deliverable, Meeting, MeetingModeData } from '../../shared/types';
import { daysIn, fmtDate } from '../util';
import { Row } from './Board';
import ColorSelect from './ColorSelect';

export default function MeetingMode({ data, refresh }: { data: Bootstrap; refresh: () => void }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [mode, setMode] = useState<MeetingModeData | null>(null);
  const [title, setTitle] = useState(data.meetingTitles[0] ?? 'Morning call');
  const [notes, setNotes] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // action item form — owner + due required by design
  const [aiTitle, setAiTitle] = useState('');
  const [aiOwner, setAiOwner] = useState(data.me.id);
  const [aiDue, setAiDue] = useState('');

  async function start(e?: React.FormEvent) {
    e?.preventDefault();
    const { meeting: m } = await api<{ meeting: Meeting }>('/api/meetings', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    setMeeting(m);
    setNotes(m.notes);
    setMode(await api<MeetingModeData>(`/api/meeting-mode?meetingId=${m.id}`));
  }

  async function reload() {
    if (meeting) setMode(await api<MeetingModeData>(`/api/meeting-mode?meetingId=${meeting.id}`));
  }

  function onNotesChange(v: string) {
    setNotes(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (meeting) api(`/api/meetings/${meeting.id}`, { method: 'PATCH', body: JSON.stringify({ notes: v }) });
    }, 800);
  }
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  async function addActionItem(e: React.FormEvent) {
    e.preventDefault();
    if (!aiTitle.trim() || !aiDue || !meeting) return;
    await api('/api/deliverables', {
      method: 'POST',
      body: JSON.stringify({ title: aiTitle, ownerId: aiOwner, dueDate: aiDue, meetingId: meeting.id }),
    });
    setAiTitle('');
    setAiDue('');
    await reload();
    refresh();
  }

  const refreshAll = async () => {
    await reload();
    refresh();
  };

  if (!meeting || !mode) {
    return (
      <main className="page meeting-start">
        <h1>Start a meeting</h1>
        <p className="muted">Opens (or resumes) today's meeting record and pulls up what the team needs to talk about.</p>
        <form onSubmit={start} className="start-form">
          <input list="meeting-titles" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meeting name" />
          <datalist id="meeting-titles">
            {data.meetingTitles.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <button type="submit" disabled={!title.trim()}>
            Start / resume
          </button>
        </form>
      </main>
    );
  }

  const itemList = (items: Deliverable[]) =>
    items.length === 0 ? (
      <p className="muted">Nothing here. 🎉</p>
    ) : (
      items.map((d) => <Row key={d.id} d={d} data={data} refresh={refreshAll} />)
    );

  // Up next, grouped by client — the order the call walks through.
  const upNextGroups = [
    ...data.clients
      .map((c) => ({ key: `c${c.id}`, label: c.name, color: c.color as string | undefined, items: mode.dueThisWeek.filter((d) => d.clientId === c.id) }))
      .filter((g) => g.items.length > 0),
    ...(mode.dueThisWeek.some((d) => d.clientId == null)
      ? [{ key: 'internal', label: 'Internal', color: undefined as string | undefined, items: mode.dueThisWeek.filter((d) => d.clientId == null) }]
      : []),
  ];

  return (
    <main className="page meeting">
      <header className="meeting-header">
        <h1>
          {mode.meeting.title} <span className="muted">· {fmtDate(mode.meeting.date)}</span>
        </h1>
        <span className="spacer" />
        <button onClick={refreshAll}>Refresh</button>
        <button
          onClick={() => {
            setMeeting(null);
            setMode(null);
            refresh();
          }}
        >
          End meeting
        </button>
      </header>

      <section className="m-section">
        <h2>Up next — due this week ({mode.dueThisWeek.length})</h2>
        {upNextGroups.length === 0 && <p className="muted">Nothing due this week. 🎉</p>}
        {upNextGroups.map((g) => (
          <div key={g.key} className="m-group">
            <h3>
              {g.color && <span className="dot" style={{ background: g.color }} />}
              {g.label}
            </h3>
            {itemList(g.items)}
          </div>
        ))}
        {mode.overdue.length > 0 && (
          <>
            <h3 className="overdue-h">Overdue ({mode.overdue.length})</h3>
            {itemList(mode.overdue)}
          </>
        )}
      </section>

      <section className="m-section m-waiting">
        <h2>Waiting on ({mode.waiting.length})</h2>
        {mode.waiting.length === 0 ? (
          <p className="muted">Not waiting on anyone. 🎉</p>
        ) : (
          mode.waiting.map((d) => (
            <div key={d.id} className="waiting-wrap">
              <span className="days-badge days-big">{daysIn(d)}d</span>
              <div className="waiting-row">
                <Row d={d} data={data} refresh={refreshAll} />
              </div>
            </div>
          ))
        )}
      </section>

      <section className="m-section m-blocked">
        <h2>Blocked ({mode.blocked.length})</h2>
        {itemList(mode.blocked)}
      </section>

      <details className="m-section m-details">
        <summary>
          <h2>
            Since last meeting{' '}
            <span className="muted">{mode.prevMeetingDate ? `(${fmtDate(mode.prevMeetingDate)})` : '(last 7 days)'}</span>
          </h2>
        </summary>
        {mode.since.length === 0 ? (
          <p className="muted">No changes recorded.</p>
        ) : (
          <ul className="activity">
            {mode.since.map((a) => (
              <li key={a.id}>
                <strong>{a.memberName}</strong> {a.kind.replace('_', ' ')} <em>{a.deliverableTitle}</em>
                {a.detail && <span className="muted"> — {a.detail}</span>}
              </li>
            ))}
          </ul>
        )}
      </details>

      <section className="m-section">
        <h2>Action items from this meeting ({mode.actionItems.length})</h2>
        {itemList(mode.actionItems)}
        <form className="new-form" onSubmit={addActionItem}>
          <input
            className="new-title"
            placeholder="New action item… (owner + due date required)"
            value={aiTitle}
            onChange={(e) => setAiTitle(e.target.value)}
          />
          <ColorSelect
            ariaLabel="Owner"
            value={String(aiOwner)}
            options={data.members.map((m) => ({ value: String(m.id), label: m.name, color: m.color }))}
            onChange={(v) => setAiOwner(Number(v))}
          />
          <input type="date" value={aiDue} onChange={(e) => setAiDue(e.target.value)} required />
          <button type="submit" disabled={!aiTitle.trim() || !aiDue}>
            Add
          </button>
        </form>
      </section>

      <section className="m-section">
        <h2>Notes</h2>
        <textarea
          className="notes"
          placeholder="Meeting notes (autosaves)…"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          rows={8}
        />
      </section>
    </main>
  );
}
