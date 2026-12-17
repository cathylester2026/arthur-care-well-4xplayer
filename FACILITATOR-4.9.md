# ACHC XPlayer 4.9 — Facilitated rehearsal candidate

Base: 4.8.1-kickoff-rehearsal commit 271965ac04450401f62a2bd333176c4c03cf8a86. The 4.7 strategic engine, six futures, budgets, dependencies, response reserves, synchronized phase flow, 4.8 design translation, and 4.8.1 full design register are unchanged. Engine remains 3.9.2-balance. Client/report version is 4.9-facilitated. No production deployment, live sessions, or database modifications.

## Facilitator changes
- Advisory run-of-show, host only: 20, 30 (default), or 45-minute time envelope. Six phase groups scale using the following 30-minute reference: 4 context, 3 select, 9 investments, 2 disruption, 7 reveals, 5 closeout. The lobby does not count.
- Manual start, pause, resume and reset; current block elapsed/remaining and overall elapsed/remaining; manual facilitator advancement remains mandatory. Block time follows the host status refresh. Timing is local to the facilitator's browser and keyed by session; it is not synchronized participant telemetry or proof of elapsed workshop time.
- Kickoff synthesis at horizons, completed and completed-then-closed sessions: 3 recorded commitments per team, up to six exact repeated outcome questions grouped by affected table (up to two per planning dimension), and link to full editable design register. Repetition is not priority; hypotheses require validation. TXT download supplements existing JSON, TXT, and CSV exports.
- No new participant input, score, strategic logic, phase gates, database actions or projector changes.

## Tests run
Node 24+ from project root, in order:
1. node design-translation-test.mjs — 687 portfolios / 2,748 exact parity comparisons to frozen 4.7; 16,488 design question sets, five five-seat workshops, 520 service requests, 370 programmatic role/phase renderings, 60 reveal and 65 export checks.
2. node rehearsal-30-test.mjs — 30 simultaneous synthetic joins, six unique full tables, all 23 phases, 6/6 portfolios and commitments, 813 service requests; same versioned engine, no duplicate seats or roster leakage.
3. node design-register-test.mjs — 185 traceable CSV rows (108 outcome, 54 opening, 5 future provision, 18 commitment), 12 columns, phase and host gates, formula protection.
4. node facilitator-49-test.mjs — 121 assertions across the clock, local pause/resume/phase transitions, preset lock/reset, session isolation, host/phase gating, 18/18 commitments, six recurring questions, count agreement with register and pending commitments/closed sessions. See facilitator-49-validation.json.

These are real staged code paths with an isolated mock REST/database and lightweight DOM, not a production network or browser visual test. Browser executable remains unavailable; actual phone, desktop, projected room and live Supabase/RPC migration testing are outstanding. Local clock follows wall time while running; it is approximate if a browser is suspended or the host refresh is delayed. No automated advances or shared timing state. Do not deploy candidate until live version/migration/permissions, visual acceptance and facilitated pilot are validated.

## Next release gate
Facilitated 30-minute rehearsal with 6 tables and 5 actual participants per table (or smaller pilot first), phone entry / projection / role controls, reconnect and late-admission testing against isolated backend, confirm output usefulness and pacing. Then freeze release candidate with agreed rollback. Preserve frozen 4.7 strategic baseline and live 4.5.
