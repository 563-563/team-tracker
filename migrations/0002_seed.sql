-- Migration number: 0002
-- Demo seed. GENERATED from src/shared/demoData.ts by scripts/gen-seed.mjs — edit there, not here.

INSERT INTO members (id, name, color) VALUES
  (1, 'Marco', '#9B2C2C'),
  (2, 'Lena', '#6B4F8C'),
  (3, 'Kara', '#3E6B8D'),
  (4, 'Owen', '#3A7D44'),
  (5, 'Esme', '#A9781F'),
  (6, 'Hugo', '#A14E76'),
  (7, 'Greta', '#2F7A78'),
  (8, 'Hal', '#5C6B3C'),
  (9, 'Aria', '#8A5A3B'),
  (10, 'Elle', '#4E5D8C'),
  (11, 'Sam', '#B0622F');

INSERT INTO clients (id, name, color, notes, start_month) VALUES
  (1, 'Solara', '#4E5D8C', 'Article series + 45-edition daily newsletter run (pre-planned topics). Newsletter strategy work starts mid-June. Client quiet since late May.', '2026-06'),
  (2, 'Driftpay', '#3A7D44', '6 creative articles over 3 months (2/month), Jul-Sep. Sponsor does not dictate content - lifestyle / opinion / interview angles, not guides. Launch on the 15th; first article before the pre-deposit window opens.', '2026-07'),
  (3, 'Helio', '#B0622F', 'Narrative piece on Lumo (their consumer app) - NOT about Helio itself. Pre-deposit narrative guide first, complete guide to follow. Getting info out of them is painful.', '2026-07'),
  (4, 'Swapfest', '#3E6B8D', 'One article shipped; video/livestream content over 3 months. Tournament with client-fronted prize fund (amount unconfirmed).', '2026-06'),
  (5, 'Podlife', '#A14E76', 'Pre-deposit campaign: article 1 on Jul 6, article 2 on Jul 15, livestream Jul 25.', '2026-07'),
  (6, 'Northwind', '#2F7A78', 'Article engagement, feedback rounds ongoing.', '2026-06'),
  (7, 'Opal', '#8A5A3B', 'Deal pending.', NULL),
  (8, 'Tessera', '#5C6B3C', 'Deal pending - no work until their launch and payment is received.', NULL),
  (9, 'Inkwell', '#6B4F8C', '3-month programme, monthly retainer (signed). M1: Complete Guide + launch livestream. M2: development research piece + studio shoot day (two video formats captured in one trip). M3: Off The Record release + companion editorial bookend. Worth A Look newsletter feature monthly (x3). Always-on distribution throughout. Months are flexible windows around the client timeline.', '2026-06');

INSERT INTO meetings (id, title, date, notes, created_at) VALUES
  (1, 'Morning call', '2026-06-09', 'Solara article out today pending code confirmation. Podcast delayed - goes out tomorrow. Swapfest article Thursday per client. Helio/Lumo info still missing despite multiple asks. Prize fund details unconfirmed - Lena chasing.', '2026-06-09T08:00:49Z'),
  (2, 'Morning call', '2026-06-10', 'Driftpay scope agreed: 6 creative articles over 3 months, full creative control. Saturated-topic coverage deprioritised. Helio briefs going out today. Opal and Tessera deals pending.', '2026-06-10T08:00:41Z'),
  (3, 'Morning call', '2026-06-11', 'Solara quiet since late May - continuing work not critical to forecasting. Inkwell content ready for a full week. Podlife schedule locked (Jul 6 / 15 / 25). Holiday dates wanted 2 weeks ahead. Rebuilding the tracker - focus on what’s coming up, not what’s done.', '2026-06-11T08:00:39Z');

INSERT INTO deliverables (id, title, notes, owner_id, client_id, status, status_note, kind, due_date, meeting_id, created_at, updated_at, completed_at, position) VALUES
  (1, 'Incorporate Northwind feedback on article', 'Two comments so far. Wait for the full in-depth pass before revising to avoid two rounds.', 3, 6, 'in_progress', '', 'editorial', '2026-06-11', 3, '2026-06-10T08:05:00Z', '2026-06-10T08:05:00Z', NULL, 10),
  (2, 'Solara newsletter - 45-edition topic plan', 'Pre-planned topics so daily writing is consistent.', 2, 1, 'in_progress', '', 'newsletter', '2026-06-13', NULL, '2026-06-08T09:00:00Z', '2026-06-08T09:00:00Z', NULL, 20),
  (3, 'Start Solara newsletter strategies', '', 4, 1, 'todo', '', 'newsletter', '2026-06-15', 3, '2026-06-11T08:30:00Z', '2026-06-11T08:30:00Z', NULL, 30),
  (4, 'Review pinned Solara docs for overlaps', 'Check existing docs before writing.', 4, 1, 'todo', '', 'other', '2026-06-12', 3, '2026-06-11T08:30:00Z', '2026-06-11T08:30:00Z', NULL, 40),
  (5, 'Solara - get client response on follow-up', '', 2, 1, 'waiting', 'No response since late May despite follow-up.', 'other', NULL, NULL, '2026-05-28T10:00:00Z', '2026-05-28T10:00:00Z', NULL, 50),
  (6, 'AI token-efficiency article', 'Practical-prompts angle. Kara is time-constrained until 22 Jun.', 3, NULL, 'todo', '', 'editorial', '2026-06-22', NULL, '2026-06-11T08:35:00Z', '2026-06-11T08:35:00Z', NULL, 60),
  (7, 'Insurance fees article', '', 4, NULL, 'in_progress', '', 'editorial', '2026-06-16', NULL, '2026-06-05T09:00:00Z', '2026-06-05T09:00:00Z', NULL, 70),
  (8, 'Instagram carousels', 'Slides 1-8 drafted, nearly there.', 1, NULL, 'in_progress', '', 'graphics', '2026-06-12', NULL, '2026-06-09T09:00:00Z', '2026-06-09T09:00:00Z', NULL, 80),
  (9, 'Newsletter growth action plan', 'Follow-up to the competitive newsletter analysis.', 6, NULL, 'in_progress', '', 'newsletter', '2026-06-13', NULL, '2026-06-11T05:15:00Z', '2026-06-11T05:15:00Z', NULL, 90),
  (10, 'Chase Helio on article status', 'Last attempt got a reaction emoji only.', 2, 3, 'in_progress', '', 'other', '2026-06-12', 2, '2026-06-10T08:20:00Z', '2026-06-10T08:20:00Z', NULL, 100),
  (11, 'Rebuild team tracker (this tool)', 'Shift focus from "what have you done" to "what are you doing and what’s coming up".', 11, NULL, 'in_progress', '', 'other', '2026-06-18', 3, '2026-06-11T08:45:00Z', '2026-06-11T08:45:00Z', NULL, 110),
  (12, 'PoUW protocols comparison piece', '', 5, NULL, 'in_progress', '', 'editorial', '2026-06-16', NULL, '2026-06-02T09:45:00Z', '2026-06-02T09:45:00Z', NULL, 120),
  (13, 'Individual planning conversations with team', 'Forward-planned work aligned with what each person wants to do.', 1, NULL, 'todo', '', 'other', '2026-06-19', 3, '2026-06-11T08:45:00Z', '2026-06-11T08:45:00Z', NULL, 130),
  (14, 'Propose merged meeting format', '', 1, NULL, 'todo', '', 'other', '2026-06-17', 3, '2026-06-11T08:45:00Z', '2026-06-11T08:45:00Z', NULL, 140),
  (15, 'Collect team holiday dates (2 weeks notice)', '', 1, NULL, 'todo', '', 'other', '2026-06-18', 3, '2026-06-11T08:45:00Z', '2026-06-11T08:45:00Z', NULL, 150),
  (16, 'News account logo rebrand', 'On-brand logo for the news account; planned to be used more in Q3.', 10, NULL, 'todo', '', 'graphics', '2026-06-20', NULL, '2026-05-26T10:30:00Z', '2026-05-26T10:30:00Z', NULL, 160),
  (17, 'Helio narrative guide (pre-deposits)', 'A narrative piece about Lumo, not Helio itself. Cannot start without narrative context.', 3, 3, 'waiting', 'Client hasn’t provided narrative context despite multiple asks.', 'editorial', '2026-07-06', NULL, '2026-06-08T09:00:00Z', '2026-06-08T09:00:00Z', NULL, 170),
  (18, 'Confirm Swapfest prize fund + winner split', 'Client claimed they’d front the prize fund; amount and distribution unconfirmed.', 2, 4, 'waiting', 'Awaiting client confirmation of amount and split.', 'other', '2026-06-12', 1, '2026-06-09T08:30:00Z', '2026-06-09T08:30:00Z', NULL, 180),
  (19, 'Opal - confirm pending deal', '', 1, 7, 'waiting', 'Deal pending; awaiting client confirmation.', 'other', NULL, 2, '2026-06-10T08:25:00Z', '2026-06-10T08:25:00Z', NULL, 190),
  (20, 'Tessera kickoff', '', 1, 8, 'waiting', 'No work until launch and payment is received.', 'other', NULL, 2, '2026-06-10T08:25:00Z', '2026-06-10T08:25:00Z', NULL, 200),
  (21, 'Solara article', '', 2, 1, 'done', '', 'editorial', '2026-06-09', NULL, '2026-06-04T09:00:00Z', '2026-06-09T18:00:00Z', '2026-06-09T18:00:00Z', 210),
  (22, 'Podcast episode', 'Delayed on the recording side; consistent posting time matters more than format.', 8, NULL, 'done', '', 'video', '2026-06-10', NULL, '2026-06-05T09:00:00Z', '2026-06-10T15:00:00Z', '2026-06-10T15:00:00Z', 220),
  (23, 'Swapfest article', '', 2, 4, 'done', '', 'editorial', '2026-06-11', NULL, '2026-06-05T09:00:00Z', '2026-06-11T14:10:00Z', '2026-06-11T14:10:00Z', 230),
  (24, 'Competitive newsletter analysis', '', 6, NULL, 'done', '', 'newsletter', NULL, NULL, '2026-06-08T09:00:00Z', '2026-06-11T05:11:00Z', '2026-06-11T05:11:00Z', 240),
  (25, 'Inkwell feature', '', 6, 9, 'done', '', 'newsletter', '2026-05-28', NULL, '2026-05-20T09:00:00Z', '2026-05-28T12:00:00Z', '2026-05-28T12:00:00Z', 250),
  (26, 'Send Driftpay overview + creative brief to team', '', 1, 2, 'done', '', 'other', '2026-06-10', 2, '2026-06-10T08:20:00Z', '2026-06-10T12:00:00Z', '2026-06-10T12:00:00Z', 260),
  (27, 'Driftpay article 1', 'Before the pre-deposit window opens. Creative angle, not a guide.', NULL, 2, 'planned', '', 'editorial', '2026-07-06', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 270),
  (28, 'Driftpay article 2', '', NULL, 2, 'planned', '', 'editorial', '2026-07-20', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 280),
  (29, 'Driftpay article 3', '', NULL, 2, 'planned', '', 'editorial', '2026-08-05', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 290),
  (30, 'Driftpay article 4', '', NULL, 2, 'planned', '', 'editorial', '2026-08-19', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 300),
  (31, 'Driftpay article 5', '', NULL, 2, 'planned', '', 'editorial', '2026-09-02', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 310),
  (32, 'Driftpay article 6', '', NULL, 2, 'planned', '', 'editorial', '2026-09-16', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 320),
  (33, 'Podlife article 1', '', NULL, 5, 'planned', '', 'editorial', '2026-07-06', NULL, '2026-06-11T08:50:00Z', '2026-06-11T08:50:00Z', NULL, 330),
  (34, 'Podlife article 2 (pre-deposit campaign)', '', NULL, 5, 'planned', '', 'editorial', '2026-07-15', NULL, '2026-06-11T08:50:00Z', '2026-06-11T08:50:00Z', NULL, 340),
  (35, 'Podlife livestream', '', NULL, 5, 'planned', '', 'livestream', '2026-07-25', NULL, '2026-06-11T08:50:00Z', '2026-06-11T08:50:00Z', NULL, 350),
  (36, 'Helio complete guide', 'Follows the narrative guide.', NULL, 3, 'planned', '', 'editorial', '2026-07-24', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 360),
  (37, 'Swapfest livestream', 'Part of the 3-month video/livestream package.', NULL, 4, 'planned', '', 'livestream', '2026-07-30', NULL, '2026-06-10T08:30:00Z', '2026-06-10T08:30:00Z', NULL, 370),
  (38, 'Inkwell Complete Guide', 'Flagship long-form: what the protocol is, how it works, why it matters. SEO + LLM optimised, distributed across the full stack on launch day.', NULL, 9, 'planned', '', 'editorial', '2026-06-30', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 380),
  (39, 'Inkwell launch livestream (Finn + Cora)', 'Produced live editorial event built around the conversation the market is already having. Runs alongside the Complete Guide.', NULL, 9, 'planned', '', 'livestream', '2026-06-30', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 390),
  (40, 'Worth A Look feature #1', 'Dedicated client feature in the newsletter’s Worth A Look section. Content ready per 11 Jun call.', 6, 9, 'in_progress', '', 'newsletter', '2026-06-30', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 400),
  (41, 'Inkwell development research piece (TBD)', 'Analytical, data-driven positioning against the field. Objective in tone, sharp in conclusion. Exact scope TBD.', NULL, 9, 'planned', '', 'editorial', '2026-07-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 410),
  (42, 'Studio shoot day - On The Spot filming', 'Both video formats captured in a single trip; OTS rolls out across the remainder of the engagement. One week of notice to lock the date.', NULL, 9, 'planned', '', 'video', '2026-07-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 420),
  (43, 'Worth A Look feature #2', '', NULL, 9, 'planned', '', 'newsletter', '2026-07-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 430),
  (44, 'Off The Record - Inkwell (release)', 'Anchor thought-leadership asset: premium guided interview filmed on the month-2 shoot day, released with full clip distribution.', NULL, 9, 'planned', '', 'video', '2026-08-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 440),
  (45, 'Inkwell companion editorial feature (TBD)', 'Long-form editorial drawing from the OTR conversation - the campaign bookend. Exact scope TBD.', NULL, 9, 'planned', '', 'editorial', '2026-08-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 450),
  (46, 'Worth A Look feature #3', '', NULL, 9, 'planned', '', 'newsletter', '2026-08-31', NULL, '2026-06-11T17:00:00Z', '2026-06-11T17:00:00Z', NULL, 460);

INSERT INTO activity (deliverable_id, member_id, kind, detail, at) VALUES
  (5, 2, 'status_changed', 'in_progress -> waiting (no client response since late May)', '2026-06-01T08:00:00Z'),
  (17, 3, 'status_changed', 'todo -> waiting (no narrative context from client)', '2026-06-08T09:00:00Z'),
  (18, 2, 'status_changed', 'todo -> waiting (prize fund unconfirmed)', '2026-06-09T10:00:00Z'),
  (19, 1, 'status_changed', 'todo -> waiting (deal pending)', '2026-06-10T09:00:00Z'),
  (20, 1, 'status_changed', 'todo -> waiting (payment + launch)', '2026-06-10T09:05:00Z'),
  (21, 2, 'status_changed', 'in_progress -> done', '2026-06-09T18:00:00Z'),
  (26, 1, 'status_changed', 'todo -> done', '2026-06-10T12:00:00Z'),
  (22, 8, 'status_changed', 'in_progress -> done', '2026-06-10T15:00:00Z'),
  (24, 6, 'status_changed', 'in_progress -> done', '2026-06-11T05:11:00Z'),
  (23, 2, 'status_changed', 'in_progress -> done', '2026-06-11T14:10:00Z'),
  (1, 3, 'status_changed', 'todo -> in_progress', '2026-06-11T08:40:00Z'),
  (3, 2, 'created', '', '2026-06-11T08:30:00Z'),
  (4, 2, 'created', '', '2026-06-11T08:30:00Z'),
  (6, 3, 'created', '', '2026-06-11T08:35:00Z'),
  (9, 6, 'created', '', '2026-06-11T05:15:00Z'),
  (11, 11, 'created', '', '2026-06-11T08:45:00Z'),
  (13, 1, 'created', '', '2026-06-11T08:45:00Z'),
  (14, 1, 'created', '', '2026-06-11T08:45:00Z'),
  (15, 1, 'created', '', '2026-06-11T08:45:00Z'),
  (33, 2, 'created', '', '2026-06-11T08:50:00Z'),
  (34, 2, 'created', '', '2026-06-11T08:50:00Z'),
  (35, 2, 'created', '', '2026-06-11T08:50:00Z');

INSERT INTO deliverable_notes (deliverable_id, member_id, body, at) VALUES
  (17, 1, 'Pinged their team again for the Lumo narrative context - radio silence so far.', '2026-06-10T09:30:00Z'),
  (18, 2, 'Greta thinks it was the larger figure but waiting on written confirmation from the client.', '2026-06-10T11:00:00Z'),
  (8, 1, 'Slides 1-8 posted in channel for feedback; Hal + Lena to review.', '2026-06-11T10:50:00Z');

INSERT INTO topics (id, title, notes, member_id, client_id, status, deliverable_id, created_at, updated_at) VALUES
  (1, 'Driftpay creative angles - "what has crypto enabled for you"', 'Lifestyle / opinion / interview-style pieces. Positioning the client as enabler, not another neobank. Team has creative control.', 1, 2, 'open', NULL, '2026-06-10T09:00:00Z', '2026-06-10T09:00:00Z'),
  (2, 'LLM trading arena - PnL tracker piece', 'Possible angle on the AI-agent trading meta.', 3, NULL, 'open', NULL, '2026-05-26T15:00:00Z', '2026-05-26T15:00:00Z'),
  (3, 'Rerun NFT referral program on the next viral wave', 'Last competition went well; a rerun on the next wave would be a solid subs boost.', 6, NULL, 'open', NULL, '2026-06-09T09:00:00Z', '2026-06-09T09:00:00Z'),
  (4, 'Ridgeline - newsletter feature', 'Flagged as a probable newsletter feature + headline.', 7, NULL, 'open', NULL, '2026-05-31T21:30:00Z', '2026-05-31T21:30:00Z'),
  (5, 'PoUW protocols comparison', 'Do we have anything on proof-of-useful-work protocols in the works?', 7, NULL, 'promoted', 12, '2026-06-02T10:00:00Z', '2026-06-02T10:30:00Z'),
  (6, 'AI token-efficiency article angle', 'Practical prompts angle, developed on the 11 Jun call.', 3, NULL, 'promoted', 6, '2026-06-10T09:30:00Z', '2026-06-11T08:35:00Z'),
  (7, 'New AI model coverage', 'Deprioritised: the timeline is already saturating it with the same angles - not worth the resources.', 2, NULL, 'dropped', NULL, '2026-06-10T08:40:00Z', '2026-06-10T09:00:00Z');
