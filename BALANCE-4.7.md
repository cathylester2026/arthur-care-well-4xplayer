# ACHC XPlayer 4.7 kickoff balance candidate

Status: isolated development checkpoint, not a deployment or a release-ready multiplayer build. Base: 4.6-strategic-parity commit 9356c50144d1b0da6a07625329d2c4345edab6e5. Published 4.5 and frozen solo 3.9.1 are unchanged. The candidate is versioned 3.9.2-balance; config points to a non-production loopback test endpoint. Do not merge or deploy the candidate backend as-is. The 4.6 A3.2 proposed SQL still explicitly targets engine 3.9.1; adapt and verify it in an isolated database before integrating the new engine. Existing workshop sessions require version-specific evaluation to preserve historic outcomes.

## What changed

- Keep three futures, six moment journey, choices, budgets 8 Capital / 8 Change / 7 Operations, and actual opening-day vs future-funded capabilities.
- Credit functioning departmental intake, linked departmental diagnostics, local consultation/referral and accountable local escalation; these receive distinct conditions rather than implying fully integrated care. Local specialist consultation never substitutes for independent specialist acceptance, and local intake does not erase downstream timing risk.
- Capacity reserves now produce an observable benefit: a fragile route can become manually supported through a named, time-bound contact/update; an absent route remains fragile after the reserve, with no guaranteed new slot.
- Outcome narrative and visual fallback are conditional (no image implying a new virtual specialist or campus-wide authority for a local/manual result).
- Keep all existing strategic choices, cost rules and reserve pricing. No change to the six futures, disruption, or facilitator phase sequence.

## Results

Run from repository root with Node 24+: node balance-test.mjs. This runs the actual candidate frontend JavaScript in a VM with a lightweight DOM substitute, and actual candidate Edge Function handlers against mocked REST/database storage. The fixture preserves the five original test scenarios. No production traffic. It writes results.json and all_portfolios.json (temporary). balance-validation.json summarizes results.

- 687 feasible portfolios; 2,748 frontend/backend evaluations matched and all nonnegative.
- No-reserve portfolios: 299 improved, 388 unchanged, 0 downgraded versus original, with unchanged spend.
- No helped moments: 362/687 -> 172/687. Max 3 -> 4 without a reserve, 4 -> 5 with one. No perfect portfolio.
- Eligible reserves 1,132 -> 1,004; no-status-change reserve applications 434 -> 0. Every applied reserve costs exactly 1 Change and 1 Operations.
- Five full workshop simulations, 25 synthetic participant records, 520 handler assertions/checks and 370 programmatic screen/projection renderings; no render exceptions. Reports preserve portfolio and commitments.
- Browser executable unavailable; no fresh physical-device, viewport layout, live Supabase or concurrency validation. The standalone candidate needs a real isolated runtime and compatible SQL before multiplayer use. Clinical and operating assumptions remain workshop hypotheses, not clinical guarantees.

## Next checkpoint

Review the narrative with the ACHC facilitation team, especially how local support differs from connected care. Conduct actual phone/projector playthroughs and A3.2 isolated migration validation. Then determine whether to merge the candidate while preserving legacy session/report compatibility.
