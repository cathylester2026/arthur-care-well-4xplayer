# 4.6 release gate — strategic engine 3.9.1

The canonical strategic baseline is the single-player release at commit
`f22f9f34b2d530e2a99bc5338c837d9afca79f3e`. Do not rebalance the catalogue or alter the evaluator during this port.

## Production deployment sequence

1. Verify there are no unexpired workshops in progress. Preserve the current Edge Function source/version and the 4.5 main branch as rollback references.
2. Apply the following additive schema change using the project's normal migration workflow. Do not reset existing sessions or modify access policies. Existing sessions remain legacy.
   
   ```sql
   alter table public.cw4_sessions
     add column if not exists engine_version text not null default 'legacy';
   alter table public.cw4_teams
     add column if not exists reserve_choice text;
   alter table public.cw4_teams
     add constraint cw4_teams_reserve_choice_valid
     check (reserve_choice is null or reserve_choice in ('hold','navigation','capacity','handoff'));
   ```

   Verify the columns, constraint, RLS status and existing rows after migration. The new function uses the existing server-side service-role environment variable, never a key in the browser.

3. Deploy the `care-well-lobby` Edge Function with both `index.ts` and `engine-391.ts`. Retain its existing custom workshop-token authentication and `verify_jwt=false` setting. The updated function preserves legacy clients and sessions while refusing mixed strategic-engine versions. Do not change unrelated endpoints.
4. Test the deployed API (not just the mock): create, join, status, ownership, invalid/duplicate reserve rejection, all-table readiness, reconnect and completion. Check a legacy session as well. Confirm the exported workshop data matches the committed choices. Run browser/mobile/projector checks before releasing the new client. Use isolated test sessions.
5. Merge/publish the 4.6 client only after the API and browser checks succeed. Confirm its displayed version and live page deployment.

## Evidence from development

- 687 feasible portfolios compared with the frozen single-player engine.
- 2,748 evaluations (four reserve options for each portfolio) exactly match both multiplayer and server-side evaluator, including detailed outcomes and resources.
- Opening-day design rows generated for all 687 portfolios.
- 11 simulated frontend integration checks passed, including disruption, locked reserve, outcome, spoiler prevention, design brief, projection and report.
- 378 assertions in an in-memory simulation of the actual Edge Function handlers: four tables of five, six tables of five, and one legacy table of five. Tested version mismatch, wrong owner, stale/duplicate commits, invalid response, blocked advance, owner reassignment, participant status/reconnect, and closeout.
- These tests did not use actual HTTP traffic against Supabase, concurrent browser clients, deployed database writes or actual rendering. The live backend schema and function are not modified by this branch.

## Known follow-ups

Facilitated group replay with linked previous workshops is not implemented. Solo fast replay is retained. Run concurrent request and reconnect tests, inspect phone and projected layouts, then freeze a multiplayer pilot baseline. Keep the frozen solo repository unchanged.
