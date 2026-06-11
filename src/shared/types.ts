export type Status = 'planned' | 'todo' | 'in_progress' | 'waiting' | 'blocked' | 'done';

export const STATUS_ORDER: Status[] = ['planned', 'todo', 'in_progress', 'waiting', 'blocked', 'done'];

export const STATUS_LABELS: Record<Status, string> = {
  planned: 'Planned',
  todo: 'To do',
  in_progress: 'In progress',
  waiting: 'Waiting on',
  blocked: 'Blocked',
  done: 'Done',
};

/** Statuses whose status_note is required (who/what we're waiting on, or why blocked). */
export const NOTE_STATUSES: Status[] = ['waiting', 'blocked'];

export interface Member {
  id: number;
  name: string;
  color: string;
  active: boolean;
}

export type Kind = 'editorial' | 'graphics' | 'video' | 'newsletter' | 'livestream' | 'social' | 'other';

export const KIND_OPTIONS: Kind[] = ['editorial', 'graphics', 'video', 'newsletter', 'livestream', 'social', 'other'];

export const KIND_LABELS: Record<string, string> = {
  editorial: 'Editorial',
  graphics: 'Graphics',
  video: 'Video',
  newsletter: 'Newsletters',
  livestream: 'Livestreams',
  social: 'Social',
  other: 'Other',
};

export interface Client {
  id: number;
  name: string;
  color: string;
  notes: string;
  /** YYYY-MM — "Month 1" of the engagement; null = pending/not started. */
  startMonth: string | null;
  active: boolean;
}

export interface Deliverable {
  id: number;
  title: string;
  notes: string;
  ownerId: number | null; // null only while planned
  clientId: number | null; // null = internal work
  status: Status;
  statusNote: string;
  kind: Kind;
  dueDate: string | null;
  meetingId: number | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** Manual board ordering within a column. */
  position: number;
  /** When the current status was entered (latest status_changed, else createdAt). */
  statusSince: string;
}

export interface DeliverableNote {
  id: number;
  body: string;
  at: string;
  memberName: string;
}

export interface Meeting {
  id: number;
  title: string;
  date: string;
  notes: string;
  createdAt: string;
}

export interface ActivityEntry {
  id: number;
  kind: string;
  detail: string;
  at: string;
  deliverableId: number;
  deliverableTitle: string;
  memberName: string;
}

export type TopicStatus = 'open' | 'promoted' | 'dropped';

export interface Topic {
  id: number;
  title: string;
  notes: string;
  memberId: number | null; // proposer
  clientId: number | null;
  status: TopicStatus;
  deliverableId: number | null; // set when promoted
  createdAt: string;
  updatedAt: string;
}

export interface Bootstrap {
  me: Member;
  members: Member[];
  clients: Client[];
  deliverables: Deliverable[];
  topics: Topic[];
  meetingTitles: string[];
}

export interface MeetingModeData {
  meeting: Meeting;
  prevMeetingDate: string | null;
  since: ActivityEntry[];
  waiting: Deliverable[];
  blocked: Deliverable[];
  dueThisWeek: Deliverable[];
  overdue: Deliverable[];
  actionItems: Deliverable[];
}
