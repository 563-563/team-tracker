import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Bootstrap, Deliverable, Meeting } from '../../shared/types';
import { STATUS_LABELS } from '../../shared/types';
import { fmtDate } from '../util';

type MeetingWithItems = Meeting & { actionItems: Deliverable[] };

export default function Archive({ data }: { data: Bootstrap }) {
  const [meetings, setMeetings] = useState<MeetingWithItems[] | null>(null);

  useEffect(() => {
    api<{ meetings: MeetingWithItems[] }>('/api/meetings').then((r) => setMeetings(r.meetings));
  }, []);

  if (!meetings) return <main className="page loading">Loading…</main>;
  if (meetings.length === 0)
    return (
      <main className="page">
        <p className="muted empty">No meetings yet. Run one from Meeting mode and it'll show up here.</p>
      </main>
    );

  const ownerName = (id: number | null) => (id == null ? 'unassigned' : (data.members.find((m) => m.id === id)?.name ?? `#${id}`));
  const clientOfId = (id: number | null) => data.clients.find((c) => c.id === id);

  return (
    <main className="page">
      {meetings.map((m) => (
        <section key={m.id} className="group archive-meeting">
          <h2>
            {m.title} <span className="muted">· {fmtDate(m.date)}</span>
          </h2>
          {m.notes && <pre className="archive-notes">{m.notes}</pre>}
          {m.actionItems.length > 0 && (
            <ul className="archive-items">
              {m.actionItems.map((d) => {
                const client = clientOfId(d.clientId);
                return (
                  <li key={d.id}>
                    <span className={`pill pill-${d.status} pill-static`}>{STATUS_LABELS[d.status]}</span> {d.title}{' '}
                    {client && (
                      <span className="chip" style={{ borderColor: client.color, color: client.color }}>
                        {client.name}
                      </span>
                    )}{' '}
                    <span className="muted">
                      — {ownerName(d.ownerId)}
                      {d.dueDate ? `, due ${fmtDate(d.dueDate)}` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {!m.notes && m.actionItems.length === 0 && <p className="muted">No notes or action items recorded.</p>}
        </section>
      ))}
    </main>
  );
}
