-- Run ONLY on a disposable PostgreSQL database, never an existing Supabase project.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
create table public.cw4_sessions(id uuid primary key default gen_random_uuid(),code text unique,host_hash text,expires_at timestamptz,engine_version text,phase_revision integer,phase text,table_count integer,seats_per_table integer);
create table public.cw4_members(id uuid primary key default gen_random_uuid(),session_id uuid references cw4_sessions,token_hash text,table_no integer,seat_no integer,unique(session_id,table_no,seat_no),unique(session_id,token_hash));
create table public.cw4_teams(session_id uuid references cw4_sessions,table_no integer,primary key(session_id,table_no));
\ir backend/4.9-isolated-late-admission.sql
insert into cw4_sessions(code,host_hash,expires_at,engine_version,phase_revision,phase,table_count,seats_per_table)
 values('AABBCCDDEEFF',repeat('a',64),now()+interval '1 hour','3.9.2-balance',1,'round1',2,3);
insert into cw4_teams select id,1 from cw4_sessions;
insert into cw4_members(session_id,token_hash,table_no,seat_no) select id,repeat('b',64),1,1 from cw4_sessions;
do $$
declare v jsonb;
begin
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('c',64),1,repeat('d',64),1);
 if not (v ? 'error') then raise exception 'wrong host accepted'; end if;
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('d',64),0);
 if not (v ? 'error') then raise exception 'stale revision accepted'; end if;
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),2,repeat('d',64),1);
 if not (v ? 'error') then raise exception 'nonexisting team accepted'; end if;
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('d',64),1);
 if (v->'member'->>'seat_no') is distinct from '2' then raise exception 'valid admission failed: %',v; end if;
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('e',64),1);
 if (v->'member'->>'seat_no') is distinct from '3' then raise exception 'second admission failed: %',v; end if;
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('f',64),1);
 if not (v ? 'error') then raise exception 'full team accepted'; end if;
 if (select count(*) from cw4_members where late_admitted)<>2 then raise exception 'late flag wrong'; end if;
 if not exists(select 1 from cw4_members where seat_no=1 and not late_admitted) then raise exception 'original owner changed'; end if;
 update cw4_sessions set phase='portfolio';
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('f',64),1);
 if not (v ? 'error') then raise exception 'late phase accepted'; end if;
 update cw4_sessions set phase='round1',engine_version='3.9.1';
 v:=cw4_admit_late('AABBCCDDEEFF',repeat('a',64),1,repeat('f',64),1);
 if (v->>'error') is distinct from 'Late admission is not open at this stage' then raise exception 'wrong engine accepted'; end if;
 if has_function_privilege('anon','public.cw4_admit_late(text,text,integer,text,integer)','execute') or has_function_privilege('authenticated','public.cw4_admit_late(text,text,integer,text,integer)','execute') or not has_function_privilege('service_role','public.cw4_admit_late(text,text,integer,text,integer)','execute') then raise exception 'RPC permission mismatch'; end if;
 raise notice 'PASS: valid/reserved seats, invalid host, revision, team, capacity, phase, version, original owner and role permissions';
end $$;
