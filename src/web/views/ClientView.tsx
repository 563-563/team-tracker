import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Bootstrap, Client, Kind, Status } from '../../shared/types';
import { KIND_OPTIONS } from '../../shared/types';
import { createClientPrompt, fmtDate, todayStr } from '../util';
import { Row } from './Board';

const IN_FLIGHT_ORDER: Status[] = ['blocked', 'waiting', 'in_progress', 'todo'];

function addMonthsYM(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
function monthDiff(a: string, b: string) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}
function endOfMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}
function monthName(ym: string) {
  return new Date(ym + '-01T00:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export default function ClientView({
  data,
  refresh,
  route,
}: {
  data: Bootstrap;
  refresh: () => void;
  route: string;
}) {
  const active = data.clients.filter((c) => c.active);
  const routeId = Number(route.split('/')[2]);
  const client: Client | undefined = data.clients.find((c) => c.id === routeId) ?? active[0];

  const [notes, setNotes] = useState(client?.notes ?? '');
  const [notesDirty, setNotesDirty] = useState(false);
  useEffect(() => {
    setNotes(client?.notes ?? '');
    setNotesDirty(false);
  }, [client?.id, client?.notes]);

  // per-month add-planned form: which month bucket is open, plus its fields
  const [addingMonth, setAddingMonth] = useState<string | null>(null); // YYYY-MM or 'none'
  const [title, setTitle] = useState('');
  const [addKind, setAddKind] = useState<Kind>('editorial');
  const [extraMonths, setExtraMonths] = useState(0);

  if (!client) {
    return (
      <main className="page">
        <p className="muted empty">
          No clients yet.{' '}
          <button
            className="toggle-btn"
            onClick={async () => {
              if (await createClientPrompt()) refresh();
            }}
          >
            + New client
          </button>
        </p>
      </main>
    );
  }

  const archived = data.clients.filter((c) => !c.active);
  const items = data.deliverables.filter((d) => d.clientId === client.id);
  const inFlight = items
    .filter((d) => IN_FLIGHT_ORDER.includes(d.status))
    .sort(
      (a, b) =>
        IN_FLIGHT_ORDER.indexOf(a.status) - IN_FLIGHT_ORDER.indexOf(b.status) ||
        (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
    );
  const forecast = items
    .filter((d) => d.status === 'planned')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  const delivered = items
    .filter((d) => d.status === 'done')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));

  async function saveNotes() {
    await api(`/api/clients/${client!.id}`, { method: 'PATCH', body: JSON.stringify({ notes }) });
    setNotesDirty(false);
    refresh();
  }

  async function setArchived(active: boolean) {
    await api(`/api/clients/${client!.id}`, { method: 'PATCH', body: JSON.stringify({ active }) });
    refresh();
    if (!active) location.hash = '#/clients';
  }

  async function removeClient() {
    const open = items.filter((d) => d.status !== 'done').length;
    const msg =
      items.length === 0
        ? `Delete client "${client!.name}"?`
        : `Delete client "${client!.name}"? Its ${items.length} deliverable(s) (${open} open) will become Internal — they are NOT deleted. Usually archiving is the better call.`;
    if (!window.confirm(msg)) return;
    await api(`/api/clients/${client!.id}`, { method: 'DELETE' });
    refresh();
    location.hash = '#/clients';
  }

  async function setStartMonth(v: string) {
    await api(`/api/clients/${client!.id}`, { method: 'PATCH', body: JSON.stringify({ startMonth: v || null }) });
    refresh();
  }

  // Add a planned deliverable into a month bucket (due = end of that month, refine later).
  async function addPlanned(e: React.FormEvent, month: string) {
    e.preventDefault();
    if (!title.trim()) return;
    await api('/api/deliverables', {
      method: 'POST',
      body: JSON.stringify({
        title,
        clientId: client!.id,
        status: 'planned',
        kind: addKind,
        dueDate: month === 'none' ? undefined : endOfMonth(month),
      }),
    });
    setTitle('');
    refresh();
  }

  return (
    <main className="page">
      <div className="client-chips">
        {active.map((c) => (
          <a
            key={c.id}
            href={`#/clients/${c.id}`}
            className={`chip chip-lg ${c.id === client.id ? 'chip-active' : ''}`}
            style={{ borderColor: c.color, color: c.id === client.id ? '#fff' : c.color, background: c.id === client.id ? c.color : 'transparent' }}
          >
            {c.name}
          </a>
        ))}
        <button
          className="toggle-btn"
          onClick={async () => {
            const c = await createClientPrompt();
            if (c) {
              refresh();
              location.hash = `#/clients/${c.id}`;
            }
          }}
        >
          + New client
        </button>
      </div>

      {archived.length > 0 && (
        <p className="muted archived-row">
          Archived:{' '}
          {archived.map((c) => (
            <a key={c.id} href={`#/clients/${c.id}`} className="chip chip-muted">
              {c.name}
            </a>
          ))}
        </p>
      )}

      <header className="client-header">
        <h1 style={{ color: client.color }}>{client.name}</h1>
        {!client.active && <span className="chip chip-muted">archived</span>}
        <span className="muted">
          {delivered.length} delivered · {inFlight.length} in flight · {forecast.length} forecast
        </span>
        <span className="spacer" />
        {client.active ? (
          <button className="toggle-btn" title="Hide from pickers and chips; history stays" onClick={() => setArchived(false)}>
            Archive
          </button>
        ) : (
          <button className="toggle-btn" onClick={() => setArchived(true)}>
            Unarchive
          </button>
        )}
        <button className="danger-btn" onClick={removeClient}>
          Delete
        </button>
      </header>

      <section className="m-section">
        <h2>Engagement</h2>
        <label className="start-month">
          <span className="muted">Month 1 =</span>
          <input type="month" value={client.startMonth ?? ''} onChange={(e) => setStartMonth(e.target.value)} />
          {!client.startMonth && <span className="muted">(not set — deal pending?)</span>}
        </label>
        <textarea
          className="notes"
          rows={2}
          placeholder="The contract shape — e.g. month-to-month, 2 editorial + 1 video per month"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setNotesDirty(true);
          }}
        />
        {notesDirty && (
          <button className="toggle-btn" onClick={saveNotes}>
            Save
          </button>
        )}
      </section>

      <section className="m-section">
        <h2>In flight ({inFlight.length})</h2>
        {inFlight.length === 0 && <p className="muted">Nothing in flight.</p>}
        {inFlight.map((d) => (
          <Row key={d.id} d={d} data={data} refresh={refresh} />
        ))}
      </section>

      <section className="m-section">
        <h2>Forecast ({forecast.length})</h2>
        {(() => {
          // Month buckets: clients work month-to-month with 1–3 deliverables each.
          const scheduled = forecast.filter((d) => d.dueDate);
          const unscheduled = forecast.filter((d) => !d.dueDate);
          const monthsWithItems = [...new Set(scheduled.map((d) => d.dueDate!.slice(0, 7)))].sort();
          const displayStart =
            [client.startMonth, monthsWithItems[0]].filter(Boolean).sort()[0] ?? todayStr().slice(0, 7);
          const lastWithItems = monthsWithItems.at(-1) ?? displayStart;
          const count = monthDiff(displayStart, lastWithItems) + 1 + extraMonths;
          const months = Array.from({ length: count }, (_, i) => addMonthsYM(displayStart, i));

          const addForm = (month: string) => (
            <form className="new-form month-add" onSubmit={(e) => addPlanned(e, month)}>
              <input
                autoFocus
                className="new-title"
                placeholder={month === 'none' ? 'Add unscheduled deliverable…' : `Add deliverable for ${monthName(month)}…`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <select value={addKind} onChange={(e) => setAddKind(e.target.value as Kind)}>
                {KIND_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={!title.trim()}>
                Add
              </button>
              <button type="button" className="toggle-btn" onClick={() => setAddingMonth(null)}>
                ×
              </button>
            </form>
          );

          const bucket = (month: string, label: React.ReactNode, items: typeof forecast) => (
            <div key={month} className="month-group">
              <h3>
                {label} <span className="muted">({items.length})</span>
                <span className="spacer" />
                {addingMonth !== month && (
                  <button
                    type="button"
                    className="toggle-btn btn-sm"
                    onClick={() => {
                      setAddingMonth(month);
                      setTitle('');
                    }}
                  >
                    + Add
                  </button>
                )}
              </h3>
              {items.map((d) => (
                <Row key={d.id} d={d} data={data} refresh={refresh} />
              ))}
              {items.length === 0 && addingMonth !== month && <p className="muted month-empty">Nothing planned.</p>}
              {addingMonth === month && addForm(month)}
            </div>
          );

          return (
            <>
              {months.map((m) => {
                const n = client.startMonth ? monthDiff(client.startMonth, m) + 1 : null;
                const label = (
                  <>
                    {n != null && n >= 1 ? `Month ${n}` : monthName(m)}
                    {n != null && n >= 1 && <span className="muted month-name"> · {monthName(m)}</span>}
                  </>
                );
                return bucket(m, label, scheduled.filter((d) => d.dueDate!.slice(0, 7) === m));
              })}
              {unscheduled.length > 0 || addingMonth === 'none'
                ? bucket('none', 'Unscheduled', unscheduled)
                : null}
              <div className="month-footer">
                <button type="button" className="toggle-btn" onClick={() => setExtraMonths((x) => x + 1)}>
                  + Add month
                </button>
                {unscheduled.length === 0 && addingMonth !== 'none' && (
                  <button
                    type="button"
                    className="toggle-btn"
                    onClick={() => {
                      setAddingMonth('none');
                      setTitle('');
                    }}
                  >
                    + Unscheduled
                  </button>
                )}
              </div>
              <p className="muted hint">
                New items land as <em>planned</em>, due end of their month — open one to set the exact day or promote
                it with an owner.
              </p>
            </>
          );
        })()}
      </section>

      <section className="m-section">
        <h2>Delivered ({delivered.length})</h2>
        {delivered.length === 0 && <p className="muted">Nothing delivered yet.</p>}
        <ul className="archive-items">
          {delivered.map((d) => (
            <li key={d.id}>
              <span className="pill pill-done pill-static">Done</span> {d.title}{' '}
              <span className="muted">— {fmtDate(d.completedAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
