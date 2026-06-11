import { useRef, useState } from 'react';
import type { Bootstrap, Deliverable } from '../../shared/types';
import { clientOf, isOverdue, ownerOf, patchDeliverable, todayStr } from '../util';
import EditModal from './EditModal';

const PX_PER_DAY = 26;
const WEEKS_BACK = 3;
const WEEKS_TOTAL = 11;

function addDays(iso: string, n: number) {
  const dt = new Date(iso + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

function addMonths(yyyymm: string, n: number) {
  const [y, m] = yyyymm.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return dt.toISOString().slice(0, 7);
}

function mondayOf(iso: string) {
  const dt = new Date(iso + 'T00:00:00Z');
  return addDays(iso, -((dt.getUTCDay() + 6) % 7));
}

function dayIndex(start: string, iso: string) {
  return Math.round((new Date(iso + 'T00:00:00Z').getTime() - new Date(start + 'T00:00:00Z').getTime()) / 864e5);
}

export default function Timeline({ data, refresh }: { data: Bootstrap; refresh: () => void }) {
  const [view, setView] = useState<'lanes' | 'calendar'>('lanes');
  const [laneBy, setLaneBy] = useState<'member' | 'client'>('member');
  const [month, setMonth] = useState(todayStr().slice(0, 7)); // YYYY-MM
  const [editing, setEditing] = useState<Deliverable | null>(null);
  const dragId = useRef<number | null>(null);

  async function moveDue(newDate: string) {
    const d = data.deliverables.find((x) => x.id === dragId.current);
    dragId.current = null;
    if (!d || d.dueDate === newDate) return;
    await patchDeliverable(d.id, { dueDate: newDate });
    refresh();
  }

  const modal = editing && (
    <EditModal d={editing} data={data} refresh={refresh} onClose={() => setEditing(null)} />
  );

  const toolbar = (extra: React.ReactNode) => (
    <div className="toolbar">
      <h1 className="tl-title">Timeline</h1>
      <span className="spacer" />
      {extra}
      <button className="toggle-btn" onClick={() => setView(view === 'lanes' ? 'calendar' : 'lanes')}>
        {view === 'lanes' ? 'Calendar view' : 'Lanes view'}
      </button>
    </div>
  );

  // ---------------- calendar view ----------------
  if (view === 'calendar') {
    const first = month + '-01';
    const gridStart = mondayOf(first);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
    const monthLabel = new Date(first + 'T00:00:00').toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
    const byDate = (date: string) =>
      data.deliverables
        .filter((d) => d.dueDate === date)
        .sort((a, b) => a.position - b.position);

    return (
      <main className="page page-wide">
        {toolbar(
          <span className="cal-nav">
            <button className="toggle-btn" onClick={() => setMonth(addMonths(month, -1))}>
              ‹
            </button>
            <span className="cal-month">{monthLabel}</span>
            <button className="toggle-btn" onClick={() => setMonth(addMonths(month, 1))}>
              ›
            </button>
            <button className="toggle-btn" onClick={() => setMonth(todayStr().slice(0, 7))}>
              Today
            </button>
          </span>
        )}
        <div className="cal-weekdays">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((date) => {
            const inMonth = date.slice(0, 7) === month;
            const isToday = date === todayStr();
            return (
              <div
                key={date}
                className={`cal-cell ${inMonth ? '' : 'cal-other'} ${isToday ? 'cal-today' : ''}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => moveDue(date)}
              >
                <span className="cal-daynum">{Number(date.slice(8))}</span>
                {byDate(date).map((d) => {
                  const client = clientOf(data, d);
                  const owner = ownerOf(data, d);
                  return (
                    <div
                      key={d.id}
                      className={`cal-item st-${d.status} ${isOverdue(d) ? 'tl-overdue' : ''}`}
                      style={{ borderLeftColor: client?.color ?? owner?.color }}
                      draggable
                      onDragStart={() => (dragId.current = d.id)}
                      onClick={() => setEditing(d)}
                      title={`${d.title}${client ? ` · ${client.name}` : ''}${owner ? ` · ${owner.name}` : ' · unassigned'}`}
                    >
                      {d.title}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p className="muted hint">
          Items appear on their due date — drag to another day to reschedule, click to edit. Dashed items are
          forecast (planned).
        </p>
        {modal}
      </main>
    );
  }

  // ---------------- lanes view ----------------
  const start = addDays(mondayOf(todayStr()), -7 * WEEKS_BACK);
  const totalDays = WEEKS_TOTAL * 7;
  const width = totalDays * PX_PER_DAY;
  const todayX = dayIndex(start, todayStr()) * PX_PER_DAY;

  const inRange = (d: Deliverable) => {
    if (!d.dueDate) return false;
    const i = dayIndex(start, d.dueDate);
    return i >= 0 && i < totalDays;
  };
  const items = data.deliverables.filter(inRange);

  type Lane = { key: string; label: string; color?: string; items: Deliverable[] };
  const lanes: Lane[] =
    laneBy === 'member'
      ? [
          ...data.members.map((m) => ({
            key: `m${m.id}`,
            label: m.name,
            color: m.color,
            items: items.filter((d) => d.ownerId === m.id),
          })),
          { key: 'unassigned', label: 'Unassigned', items: items.filter((d) => d.ownerId == null) },
        ]
      : [
          ...data.clients
            .filter((c) => c.active)
            .map((c) => ({
              key: `c${c.id}`,
              label: c.name,
              color: c.color,
              items: items.filter((d) => d.clientId === c.id),
            })),
          { key: 'internal', label: 'Internal', items: items.filter((d) => d.clientId == null) },
        ];

  const weeks = Array.from({ length: WEEKS_TOTAL }, (_, i) => addDays(start, i * 7));

  async function dropOnLane(e: React.DragEvent, laneEl: HTMLDivElement) {
    const rect = laneEl.getBoundingClientRect();
    const day = Math.max(0, Math.min(totalDays - 1, Math.round((e.clientX - rect.left) / PX_PER_DAY)));
    await moveDue(addDays(start, day));
  }

  return (
    <main className="page page-wide">
      {toolbar(
        <label className="muted">
          Lanes{' '}
          <select value={laneBy} onChange={(e) => setLaneBy(e.target.value as 'member' | 'client')}>
            <option value="member">per member</option>
            <option value="client">per client</option>
          </select>
        </label>
      )}
      <div className="tl-scroll">
        <div className="tl-inner" style={{ width: width + 150 }}>
          <div className="tl-header">
            <div className="tl-label" />
            <div className="tl-track" style={{ width }}>
              {weeks.map((w) => (
                <span key={w} className="tl-week" style={{ left: dayIndex(start, w) * PX_PER_DAY }}>
                  {new Date(w + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              ))}
              <span className="tl-today-flag" style={{ left: todayX }}>
                today
              </span>
            </div>
          </div>
          {lanes
            .filter((l) => l.items.length > 0 || l.key === 'unassigned')
            .map((lane) => (
              <div key={lane.key} className="tl-row">
                <div className="tl-label">
                  {lane.color && <span className="dot" style={{ background: lane.color }} />}
                  {lane.label}
                </div>
                <div
                  className="tl-track"
                  style={{ width }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => dropOnLane(e, e.currentTarget)}
                >
                  {weeks.map((w) => (
                    <span key={w} className="tl-gridline" style={{ left: dayIndex(start, w) * PX_PER_DAY }} />
                  ))}
                  <span className="tl-todayline" style={{ left: todayX }} />
                  {lane.items
                    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
                    .map((d) => {
                      const client = clientOf(data, d);
                      const owner = ownerOf(data, d);
                      return (
                        <div
                          key={d.id}
                          className={`tl-item st-${d.status} ${isOverdue(d) ? 'tl-overdue' : ''}`}
                          style={{
                            left: dayIndex(start, d.dueDate!) * PX_PER_DAY,
                            borderColor: laneBy === 'member' ? client?.color : owner?.color,
                          }}
                          draggable
                          onDragStart={() => (dragId.current = d.id)}
                          onClick={() => setEditing(d)}
                          title={`${d.title}${d.dueDate ? ` · due ${d.dueDate}` : ''}${d.statusNote ? `\n${d.statusNote}` : ''}`}
                        >
                          {d.title}
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
        </div>
      </div>
      <p className="muted hint">
        Items are placed by due date — drag a bar to move it, click to edit. Hollow/dashed bars are planned
        (forecast); the Unassigned lane is forecast pressure someone has to absorb.
      </p>
      {modal}
    </main>
  );
}
