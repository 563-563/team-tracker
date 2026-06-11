-- Migration number: 0001
CREATE TABLE members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  -- YYYY-MM = "Month 1" of the engagement; null = pending
  start_month TEXT,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE deliverables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  -- nullable only while status = 'planned'
  owner_id INTEGER REFERENCES members(id),
  -- null = internal work
  client_id INTEGER REFERENCES clients(id),
  -- planned | todo | in_progress | waiting | blocked | done
  status TEXT NOT NULL DEFAULT 'todo',
  -- required when status is waiting (who/what) or blocked (why)
  status_note TEXT NOT NULL DEFAULT '',
  -- editorial | graphics | video | newsletter | livestream | social | other
  kind TEXT NOT NULL DEFAULT 'other',
  due_date TEXT,
  meeting_id INTEGER REFERENCES meetings(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT,
  -- manual board ordering within a column (fractional ranking)
  position REAL NOT NULL DEFAULT 0
);

CREATE TABLE deliverable_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deliverable_id INTEGER NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id),
  body TEXT NOT NULL,
  at TEXT NOT NULL
);

CREATE TABLE topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  member_id INTEGER REFERENCES members(id),
  client_id INTEGER REFERENCES clients(id),
  -- open | promoted | dropped
  status TEXT NOT NULL DEFAULT 'open',
  deliverable_id INTEGER REFERENCES deliverables(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deliverable_id INTEGER NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id),
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);

CREATE INDEX idx_activity_at ON activity(at);
CREATE INDEX idx_deliverables_status ON deliverables(status);
CREATE INDEX idx_deliverables_meeting ON deliverables(meeting_id);
CREATE INDEX idx_deliverables_client ON deliverables(client_id);
CREATE INDEX idx_notes_deliverable ON deliverable_notes(deliverable_id);
CREATE INDEX idx_topics_status ON topics(status);
