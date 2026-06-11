// The canonical demo dataset — fictional clients, members and notes, but the
// real *shapes*: month-to-month engagements, a waiting-on-client chase list,
// a forecast, meeting history. Used by the GitHub Pages demo (in-browser mock
// API) and by scripts/gen-seed.mjs to generate migrations/0002_seed.sql.

export const DEMO_MEMBERS = [
  { id: 1, name: 'Marco', color: '#9B2C2C', active: true },
  { id: 2, name: 'Lena', color: '#6B4F8C', active: true },
  { id: 3, name: 'Kara', color: '#3E6B8D', active: true },
  { id: 4, name: 'Owen', color: '#3A7D44', active: true },
  { id: 5, name: 'Esme', color: '#A9781F', active: true },
  { id: 6, name: 'Hugo', color: '#A14E76', active: true },
  { id: 7, name: 'Greta', color: '#2F7A78', active: true },
  { id: 8, name: 'Hal', color: '#5C6B3C', active: true },
  { id: 9, name: 'Aria', color: '#8A5A3B', active: true },
  { id: 10, name: 'Elle', color: '#4E5D8C', active: true },
  { id: 11, name: 'Sam', color: '#B0622F', active: true },
];

export const DEMO_CLIENTS = [
  { id: 1, name: 'Solara', color: '#4E5D8C', startMonth: '2026-06', active: true, notes: 'Article series + 45-edition daily newsletter run (pre-planned topics). Newsletter strategy work starts mid-June. Client quiet since late May.' },
  { id: 2, name: 'Driftpay', color: '#3A7D44', startMonth: '2026-07', active: true, notes: '6 creative articles over 3 months (2/month), Jul-Sep. Sponsor does not dictate content - lifestyle / opinion / interview angles, not guides. Launch on the 15th; first article before the pre-deposit window opens.' },
  { id: 3, name: 'Helio', color: '#B0622F', startMonth: '2026-07', active: true, notes: 'Narrative piece on Lumo (their consumer app) - NOT about Helio itself. Pre-deposit narrative guide first, complete guide to follow. Getting info out of them is painful.' },
  { id: 4, name: 'Swapfest', color: '#3E6B8D', startMonth: '2026-06', active: true, notes: 'One article shipped; video/livestream content over 3 months. Tournament with client-fronted prize fund (amount unconfirmed).' },
  { id: 5, name: 'Podlife', color: '#A14E76', startMonth: '2026-07', active: true, notes: 'Pre-deposit campaign: article 1 on Jul 6, article 2 on Jul 15, livestream Jul 25.' },
  { id: 6, name: 'Northwind', color: '#2F7A78', startMonth: '2026-06', active: true, notes: 'Article engagement, feedback rounds ongoing.' },
  { id: 7, name: 'Opal', color: '#8A5A3B', startMonth: null, active: true, notes: 'Deal pending.' },
  { id: 8, name: 'Tessera', color: '#5C6B3C', startMonth: null, active: true, notes: 'Deal pending - no work until their launch and payment is received.' },
  { id: 9, name: 'Inkwell', color: '#6B4F8C', startMonth: '2026-06', active: true, notes: '3-month programme, monthly retainer (signed). M1: Complete Guide + launch livestream. M2: development research piece + studio shoot day (two video formats captured in one trip). M3: Off The Record release + companion editorial bookend. Worth A Look newsletter feature monthly (x3). Always-on distribution throughout. Months are flexible windows around the client timeline.' },
];

export const DEMO_MEETINGS = [
  { id: 1, title: 'Morning call', date: '2026-06-09', createdAt: '2026-06-09T08:00:49Z', notes: 'Solara article out today pending code confirmation. Podcast delayed - goes out tomorrow. Swapfest article Thursday per client. Helio/Lumo info still missing despite multiple asks. Prize fund details unconfirmed - Lena chasing.' },
  { id: 2, title: 'Morning call', date: '2026-06-10', createdAt: '2026-06-10T08:00:41Z', notes: 'Driftpay scope agreed: 6 creative articles over 3 months, full creative control. Saturated-topic coverage deprioritised. Helio briefs going out today. Opal and Tessera deals pending.' },
  { id: 3, title: 'Morning call', date: '2026-06-11', createdAt: '2026-06-11T08:00:39Z', notes: 'Solara quiet since late May - continuing work not critical to forecasting. Inkwell content ready for a full week. Podlife schedule locked (Jul 6 / 15 / 25). Holiday dates wanted 2 weeks ahead. Rebuilding the tracker - focus on what’s coming up, not what’s done.' },
];

// [id, title, notes, ownerId, clientId, status, statusNote, kind, dueDate, meetingId, createdAt, completedAt]
type Row = [number, string, string, number | null, number | null, string, string, string, string | null, number | null, string, string | null];

const ROWS: Row[] = [
  [1, 'Incorporate Northwind feedback on article', 'Two comments so far. Wait for the full in-depth pass before revising to avoid two rounds.', 3, 6, 'in_progress', '', 'editorial', '2026-06-11', 3, '2026-06-10T08:05:00Z', null],
  [2, 'Solara newsletter - 45-edition topic plan', 'Pre-planned topics so daily writing is consistent.', 2, 1, 'in_progress', '', 'newsletter', '2026-06-13', null, '2026-06-08T09:00:00Z', null],
  [3, 'Start Solara newsletter strategies', '', 4, 1, 'todo', '', 'newsletter', '2026-06-15', 3, '2026-06-11T08:30:00Z', null],
  [4, 'Review pinned Solara docs for overlaps', 'Check existing docs before writing.', 4, 1, 'todo', '', 'other', '2026-06-12', 3, '2026-06-11T08:30:00Z', null],
  [5, 'Solara - get client response on follow-up', '', 2, 1, 'waiting', 'No response since late May despite follow-up.', 'other', null, null, '2026-05-28T10:00:00Z', null],
  [6, 'AI token-efficiency article', 'Practical-prompts angle. Kara is time-constrained until 22 Jun.', 3, null, 'todo', '', 'editorial', '2026-06-22', null, '2026-06-11T08:35:00Z', null],
  [7, 'Insurance fees article', '', 4, null, 'in_progress', '', 'editorial', '2026-06-16', null, '2026-06-05T09:00:00Z', null],
  [8, 'Instagram carousels', 'Slides 1-8 drafted, nearly there.', 1, null, 'in_progress', '', 'graphics', '2026-06-12', null, '2026-06-09T09:00:00Z', null],
  [9, 'Newsletter growth action plan', 'Follow-up to the competitive newsletter analysis.', 6, null, 'in_progress', '', 'newsletter', '2026-06-13', null, '2026-06-11T05:15:00Z', null],
  [10, 'Chase Helio on article status', 'Last attempt got a reaction emoji only.', 2, 3, 'in_progress', '', 'other', '2026-06-12', 2, '2026-06-10T08:20:00Z', null],
  [11, 'Rebuild team tracker (this tool)', 'Shift focus from "what have you done" to "what are you doing and what’s coming up".', 11, null, 'in_progress', '', 'other', '2026-06-18', 3, '2026-06-11T08:45:00Z', null],
  [12, 'PoUW protocols comparison piece', '', 5, null, 'in_progress', '', 'editorial', '2026-06-16', null, '2026-06-02T09:45:00Z', null],
  [13, 'Individual planning conversations with team', 'Forward-planned work aligned with what each person wants to do.', 1, null, 'todo', '', 'other', '2026-06-19', 3, '2026-06-11T08:45:00Z', null],
  [14, 'Propose merged meeting format', '', 1, null, 'todo', '', 'other', '2026-06-17', 3, '2026-06-11T08:45:00Z', null],
  [15, 'Collect team holiday dates (2 weeks notice)', '', 1, null, 'todo', '', 'other', '2026-06-18', 3, '2026-06-11T08:45:00Z', null],
  [16, 'News account logo rebrand', 'On-brand logo for the news account; planned to be used more in Q3.', 10, null, 'todo', '', 'graphics', '2026-06-20', null, '2026-05-26T10:30:00Z', null],
  [17, 'Helio narrative guide (pre-deposits)', 'A narrative piece about Lumo, not Helio itself. Cannot start without narrative context.', 3, 3, 'waiting', 'Client hasn’t provided narrative context despite multiple asks.', 'editorial', '2026-07-06', null, '2026-06-08T09:00:00Z', null],
  [18, 'Confirm Swapfest prize fund + winner split', 'Client claimed they’d front the prize fund; amount and distribution unconfirmed.', 2, 4, 'waiting', 'Awaiting client confirmation of amount and split.', 'other', '2026-06-12', 1, '2026-06-09T08:30:00Z', null],
  [19, 'Opal - confirm pending deal', '', 1, 7, 'waiting', 'Deal pending; awaiting client confirmation.', 'other', null, 2, '2026-06-10T08:25:00Z', null],
  [20, 'Tessera kickoff', '', 1, 8, 'waiting', 'No work until launch and payment is received.', 'other', null, 2, '2026-06-10T08:25:00Z', null],
  [21, 'Solara article', '', 2, 1, 'done', '', 'editorial', '2026-06-09', null, '2026-06-04T09:00:00Z', '2026-06-09T18:00:00Z'],
  [22, 'Podcast episode', 'Delayed on the recording side; consistent posting time matters more than format.', 8, null, 'done', '', 'video', '2026-06-10', null, '2026-06-05T09:00:00Z', '2026-06-10T15:00:00Z'],
  [23, 'Swapfest article', '', 2, 4, 'done', '', 'editorial', '2026-06-11', null, '2026-06-05T09:00:00Z', '2026-06-11T14:10:00Z'],
  [24, 'Competitive newsletter analysis', '', 6, null, 'done', '', 'newsletter', null, null, '2026-06-08T09:00:00Z', '2026-06-11T05:11:00Z'],
  [25, 'Inkwell feature', '', 6, 9, 'done', '', 'newsletter', '2026-05-28', null, '2026-05-20T09:00:00Z', '2026-05-28T12:00:00Z'],
  [26, 'Send Driftpay overview + creative brief to team', '', 1, 2, 'done', '', 'other', '2026-06-10', 2, '2026-06-10T08:20:00Z', '2026-06-10T12:00:00Z'],
  [27, 'Driftpay article 1', 'Before the pre-deposit window opens. Creative angle, not a guide.', null, 2, 'planned', '', 'editorial', '2026-07-06', null, '2026-06-10T08:30:00Z', null],
  [28, 'Driftpay article 2', '', null, 2, 'planned', '', 'editorial', '2026-07-20', null, '2026-06-10T08:30:00Z', null],
  [29, 'Driftpay article 3', '', null, 2, 'planned', '', 'editorial', '2026-08-05', null, '2026-06-10T08:30:00Z', null],
  [30, 'Driftpay article 4', '', null, 2, 'planned', '', 'editorial', '2026-08-19', null, '2026-06-10T08:30:00Z', null],
  [31, 'Driftpay article 5', '', null, 2, 'planned', '', 'editorial', '2026-09-02', null, '2026-06-10T08:30:00Z', null],
  [32, 'Driftpay article 6', '', null, 2, 'planned', '', 'editorial', '2026-09-16', null, '2026-06-10T08:30:00Z', null],
  [33, 'Podlife article 1', '', null, 5, 'planned', '', 'editorial', '2026-07-06', null, '2026-06-11T08:50:00Z', null],
  [34, 'Podlife article 2 (pre-deposit campaign)', '', null, 5, 'planned', '', 'editorial', '2026-07-15', null, '2026-06-11T08:50:00Z', null],
  [35, 'Podlife livestream', '', null, 5, 'planned', '', 'livestream', '2026-07-25', null, '2026-06-11T08:50:00Z', null],
  [36, 'Helio complete guide', 'Follows the narrative guide.', null, 3, 'planned', '', 'editorial', '2026-07-24', null, '2026-06-10T08:30:00Z', null],
  [37, 'Swapfest livestream', 'Part of the 3-month video/livestream package.', null, 4, 'planned', '', 'livestream', '2026-07-30', null, '2026-06-10T08:30:00Z', null],
  [38, 'Inkwell Complete Guide', 'Flagship long-form: what the protocol is, how it works, why it matters. SEO + LLM optimised, distributed across the full stack on launch day.', null, 9, 'planned', '', 'editorial', '2026-06-30', null, '2026-06-11T17:00:00Z', null],
  [39, 'Inkwell launch livestream (Finn + Cora)', 'Produced live editorial event built around the conversation the market is already having. Runs alongside the Complete Guide.', null, 9, 'planned', '', 'livestream', '2026-06-30', null, '2026-06-11T17:00:00Z', null],
  [40, 'Worth A Look feature #1', 'Dedicated client feature in the newsletter’s Worth A Look section. Content ready per 11 Jun call.', 6, 9, 'in_progress', '', 'newsletter', '2026-06-30', null, '2026-06-11T17:00:00Z', null],
  [41, 'Inkwell development research piece (TBD)', 'Analytical, data-driven positioning against the field. Objective in tone, sharp in conclusion. Exact scope TBD.', null, 9, 'planned', '', 'editorial', '2026-07-31', null, '2026-06-11T17:00:00Z', null],
  [42, 'Studio shoot day - On The Spot filming', 'Both video formats captured in a single trip; OTS rolls out across the remainder of the engagement. One week of notice to lock the date.', null, 9, 'planned', '', 'video', '2026-07-31', null, '2026-06-11T17:00:00Z', null],
  [43, 'Worth A Look feature #2', '', null, 9, 'planned', '', 'newsletter', '2026-07-31', null, '2026-06-11T17:00:00Z', null],
  [44, 'Off The Record - Inkwell (release)', 'Anchor thought-leadership asset: premium guided interview filmed on the month-2 shoot day, released with full clip distribution.', null, 9, 'planned', '', 'video', '2026-08-31', null, '2026-06-11T17:00:00Z', null],
  [45, 'Inkwell companion editorial feature (TBD)', 'Long-form editorial drawing from the OTR conversation - the campaign bookend. Exact scope TBD.', null, 9, 'planned', '', 'editorial', '2026-08-31', null, '2026-06-11T17:00:00Z', null],
  [46, 'Worth A Look feature #3', '', null, 9, 'planned', '', 'newsletter', '2026-08-31', null, '2026-06-11T17:00:00Z', null],
];

export const DEMO_DELIVERABLES = ROWS.map(([id, title, notes, ownerId, clientId, status, statusNote, kind, dueDate, meetingId, createdAt, completedAt]) => ({
  id,
  title,
  notes,
  ownerId,
  clientId,
  status,
  statusNote,
  kind,
  dueDate,
  meetingId,
  createdAt,
  updatedAt: completedAt ?? createdAt,
  completedAt,
  position: id * 10,
}));

// [deliverableId, memberId, kind, detail, at]
export const DEMO_ACTIVITY = [
  [5, 2, 'status_changed', 'in_progress -> waiting (no client response since late May)', '2026-06-01T08:00:00Z'],
  [17, 3, 'status_changed', 'todo -> waiting (no narrative context from client)', '2026-06-08T09:00:00Z'],
  [18, 2, 'status_changed', 'todo -> waiting (prize fund unconfirmed)', '2026-06-09T10:00:00Z'],
  [19, 1, 'status_changed', 'todo -> waiting (deal pending)', '2026-06-10T09:00:00Z'],
  [20, 1, 'status_changed', 'todo -> waiting (payment + launch)', '2026-06-10T09:05:00Z'],
  [21, 2, 'status_changed', 'in_progress -> done', '2026-06-09T18:00:00Z'],
  [26, 1, 'status_changed', 'todo -> done', '2026-06-10T12:00:00Z'],
  [22, 8, 'status_changed', 'in_progress -> done', '2026-06-10T15:00:00Z'],
  [24, 6, 'status_changed', 'in_progress -> done', '2026-06-11T05:11:00Z'],
  [23, 2, 'status_changed', 'in_progress -> done', '2026-06-11T14:10:00Z'],
  [1, 3, 'status_changed', 'todo -> in_progress', '2026-06-11T08:40:00Z'],
  [3, 2, 'created', '', '2026-06-11T08:30:00Z'],
  [4, 2, 'created', '', '2026-06-11T08:30:00Z'],
  [6, 3, 'created', '', '2026-06-11T08:35:00Z'],
  [9, 6, 'created', '', '2026-06-11T05:15:00Z'],
  [11, 11, 'created', '', '2026-06-11T08:45:00Z'],
  [13, 1, 'created', '', '2026-06-11T08:45:00Z'],
  [14, 1, 'created', '', '2026-06-11T08:45:00Z'],
  [15, 1, 'created', '', '2026-06-11T08:45:00Z'],
  [33, 2, 'created', '', '2026-06-11T08:50:00Z'],
  [34, 2, 'created', '', '2026-06-11T08:50:00Z'],
  [35, 2, 'created', '', '2026-06-11T08:50:00Z'],
] as [number, number, string, string, string][];

// [deliverableId, memberId, body, at]
export const DEMO_NOTES = [
  [17, 1, 'Pinged their team again for the Lumo narrative context - radio silence so far.', '2026-06-10T09:30:00Z'],
  [18, 2, 'Greta thinks it was the larger figure but waiting on written confirmation from the client.', '2026-06-10T11:00:00Z'],
  [8, 1, 'Slides 1-8 posted in channel for feedback; Hal + Lena to review.', '2026-06-11T10:50:00Z'],
] as [number, number, string, string][];

// [id, title, notes, memberId, clientId, status, deliverableId, createdAt, updatedAt]
export const DEMO_TOPICS = [
  [1, 'Driftpay creative angles - "what has crypto enabled for you"', 'Lifestyle / opinion / interview-style pieces. Positioning the client as enabler, not another neobank. Team has creative control.', 1, 2, 'open', null, '2026-06-10T09:00:00Z', '2026-06-10T09:00:00Z'],
  [2, 'LLM trading arena - PnL tracker piece', 'Possible angle on the AI-agent trading meta.', 3, null, 'open', null, '2026-05-26T15:00:00Z', '2026-05-26T15:00:00Z'],
  [3, 'Rerun NFT referral program on the next viral wave', 'Last competition went well; a rerun on the next wave would be a solid subs boost.', 6, null, 'open', null, '2026-06-09T09:00:00Z', '2026-06-09T09:00:00Z'],
  [4, 'Ridgeline - newsletter feature', 'Flagged as a probable newsletter feature + headline.', 7, null, 'open', null, '2026-05-31T21:30:00Z', '2026-05-31T21:30:00Z'],
  [5, 'PoUW protocols comparison', 'Do we have anything on proof-of-useful-work protocols in the works?', 7, null, 'promoted', 12, '2026-06-02T10:00:00Z', '2026-06-02T10:30:00Z'],
  [6, 'AI token-efficiency article angle', 'Practical prompts angle, developed on the 11 Jun call.', 3, null, 'promoted', 6, '2026-06-10T09:30:00Z', '2026-06-11T08:35:00Z'],
  [7, 'New AI model coverage', 'Deprioritised: the timeline is already saturating it with the same angles - not worth the resources.', 2, null, 'dropped', null, '2026-06-10T08:40:00Z', '2026-06-10T09:00:00Z'],
] as [number, string, string, number | null, number | null, string, number | null, string, string][];
