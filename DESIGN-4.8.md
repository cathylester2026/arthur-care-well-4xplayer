# ACHC XPlayer 4.8 — Design Translation

Development checkpoint based on frozen 4.7 branch head 612cfb46dc95ac099d93fd2f1edde8e21684a5e0. The strategic engine, costs, feasible portfolios, phase progression, reserve behavior, participant enrollment and closeout commitments are unchanged. Engine identifier remains 3.9.2-balance; client/report version is 4.8-design. Published 4.5 and staged 4.6/4.7 remain untouched.

## Design conversation
- Each of the six Arthur reveals includes one optional collapsed "Translate into design" panel: a physical-design question responsive to the achieved condition, operating dependency and future provision.
- The projector and facilitator share three concise topics for the current reveal only; no future outcomes disclosed.
- Completed workshop reports include the six team-specific sets of prompts alongside existing opening-day design implications, protected provisions, strategic outcomes and three team commitments. JSON adds a designTranslation field; existing fields are preserved.
- Questions are discussion prompts, not new investment choices, requirements or clinical predictions. No additional mandatory data entry.

## Verification
Run node design-translation-test.mjs (Node 24+, no production connection). Uses the actual frontend code and Edge Function handlers with synthetic in-memory database and lightweight DOM, not a rendering browser.
- Identical 4.7 oracle digest for all 687 portfolios and 2,748 evaluations: fae4300c504dbf37533203a2ee784330d8f2ed5a9c200622263ba0b72454ac86.
- 16,488 outcome-specific design-question sets populated (6 moments x 2,748 evaluations).
- 5/5 complete five-seat workshops, 520 handler checks, 370 programmatic participant/facilitator/projector renderings; no rendering exceptions.
- 60 current-reveal panel checks (participant and projector), 65 text/JSON report assertions, including original evaluation and commitments.
- No live Supabase, physical-phone, browser layout or browser projector verification. Candidate config remains loopback-only; do not deploy until versioned-session compatibility and A3.2 migration are tested in isolation.

Next: browser/phone and projector visual pass, facilitated rehearsal focused on usefulness of questions, then isolated 30-player concurrency and late-admission validation before release.
