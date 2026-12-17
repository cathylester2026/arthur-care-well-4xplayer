-- 4.9 isolated release candidate only. Do not apply to the published 4.5 database.
-- Replaces A3.2 version gate in a dedicated validation database; existing 3.9.1 sessions are intentionally rejected.
begin;
alter table public.cw4_members add column if not exists late_admitted boolean not null default false;
create or replace function public.cw4_admit_late(p_code text,p_host_hash text,p_table integer,p_member_hash text,p_phase_revision integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 s public.cw4_sessions%rowtype;
 m public.cw4_members%rowtype;
 n integer;
begin
 select * into s from public.cw4_sessions where code=p_code for update;
 if not found or s.host_hash is distinct from p_host_hash or s.expires_at<=now() then
  return jsonb_build_object('error','Invalid facilitator credential');
 end if;
 if s.engine_version is distinct from '3.9.2-balance' or s.phase_revision<>p_phase_revision or s.phase not in ('campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3') then
  return jsonb_build_object('error','Late admission is not open at this stage');
 end if;
 if p_table is null or p_table<1 or p_table>s.table_count or not exists(select 1 from public.cw4_teams where session_id=s.id and table_no=p_table) then
  return jsonb_build_object('error','Choose an existing team');
 end if;
 if p_member_hash is null or p_member_hash !~ '^[0-9a-f]{64}$' then
  return jsonb_build_object('error','Invalid participant credential');
 end if;
 for n in 1..s.seats_per_table loop
  insert into public.cw4_members(session_id,token_hash,table_no,seat_no,late_admitted)
   values(s.id,p_member_hash,p_table,n,true)
   on conflict do nothing returning * into m;
  if found then return jsonb_build_object('member',jsonb_build_object('id',m.id,'table_no',m.table_no,'seat_no',m.seat_no)); end if;
 end loop;
 return jsonb_build_object('error','Table is full');
end;
$$;
revoke execute on function public.cw4_admit_late(text,text,integer,text,integer) from public,anon,authenticated;
grant execute on function public.cw4_admit_late(text,text,integer,text,integer) to service_role;
commit;
