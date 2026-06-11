// Generates migrations/0002_seed.sql from src/shared/demoData.ts so the SQL
// seed and the GitHub Pages demo can never drift.
// Run: node --experimental-strip-types scripts/gen-seed.mjs
import { writeFileSync } from 'node:fs';
import { DEMO_MEMBERS, DEMO_CLIENTS, DEMO_MEETINGS, DEMO_DELIVERABLES, DEMO_ACTIVITY, DEMO_NOTES, DEMO_TOPICS } from '../src/shared/demoData.ts';

const q = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? '1' : '0') : `'${String(v).replace(/'/g, "''")}'`);
const row = (vals) => `  (${vals.map(q).join(', ')})`;

let sql = `-- Migration number: 0002
-- Demo seed. GENERATED from src/shared/demoData.ts by scripts/gen-seed.mjs — edit there, not here.

INSERT INTO members (id, name, color) VALUES
${DEMO_MEMBERS.map((m) => row([m.id, m.name, m.color])).join(',\n')};

INSERT INTO clients (id, name, color, notes, start_month) VALUES
${DEMO_CLIENTS.map((c) => row([c.id, c.name, c.color, c.notes, c.startMonth])).join(',\n')};

INSERT INTO meetings (id, title, date, notes, created_at) VALUES
${DEMO_MEETINGS.map((m) => row([m.id, m.title, m.date, m.notes, m.createdAt])).join(',\n')};

INSERT INTO deliverables (id, title, notes, owner_id, client_id, status, status_note, kind, due_date, meeting_id, created_at, updated_at, completed_at, position) VALUES
${DEMO_DELIVERABLES.map((d) => row([d.id, d.title, d.notes, d.ownerId, d.clientId, d.status, d.statusNote, d.kind, d.dueDate, d.meetingId, d.createdAt, d.updatedAt, d.completedAt, d.position])).join(',\n')};

INSERT INTO activity (deliverable_id, member_id, kind, detail, at) VALUES
${DEMO_ACTIVITY.map((a) => row(a)).join(',\n')};

INSERT INTO deliverable_notes (deliverable_id, member_id, body, at) VALUES
${DEMO_NOTES.map((n) => row(n)).join(',\n')};

INSERT INTO topics (id, title, notes, member_id, client_id, status, deliverable_id, created_at, updated_at) VALUES
${DEMO_TOPICS.map((t) => row(t)).join(',\n')};
`;

writeFileSync(new URL('../migrations/0002_seed.sql', import.meta.url), sql);
console.log('wrote migrations/0002_seed.sql');
