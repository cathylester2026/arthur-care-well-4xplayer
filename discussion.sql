alter table public.cw4_sessions add column if not exists capture_version text, add column if not exists discussion_released jsonb not null default '{}'::jsonb;
alter table public.cw4_members add column if not exists discussion_votes jsonb not null default '{}'::jsonb;
alter table public.cw4_teams add column if not exists discussion_notes jsonb not null default '{}'::jsonb;
create or replace function public.cw4_capture493(p_code text,p_hash text,p_phase text,p_action text,p_value text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.cw4_sessions%rowtype; m public.cw4_members%rowtype; own boolean; valid_options text[];
begin
 select * into s from public.cw4_sessions where code=p_code for update;
 if not found or s.expires_at<=now() or s.capture_version is distinct from '4.9.3' or s.phase<>p_phase then return jsonb_build_object('error','Capture is not open for this scene'); end if;
 valid_options:=case p_phase
 when 'campus' then array['movement','information','accountability','resources','organizations']
 when 'round1' then array['experience','readiness','workforce','flexibility','coordination']
 when 'reflection' then array['arrival','diagnostics','specialist','capacity','readiness','transition'] else null end;
 if valid_options is null then return jsonb_build_object('error','No individual question here'); end if;
 own:=s.host_hash=p_hash;
 if p_action='release' and own then
  update public.cw4_sessions set discussion_released=discussion_released||jsonb_build_object(p_phase,true) where id=s.id;
  return jsonb_build_object('ok',true);
 end if;
 if own then return jsonb_build_object('error','Participant only'); end if;
 select * into m from public.cw4_members where session_id=s.id and token_hash=p_hash;
 if not found then return jsonb_build_object('error','Invalid participant credential'); end if;
 if p_action='vote' then
  if coalesce((s.discussion_released->>p_phase)::boolean,false) then return jsonb_build_object('error','Individual responses are closed'); end if;
  if not (p_value=any(valid_options)) or p_value is null then return jsonb_build_object('error','Invalid response'); end if;
  if m.discussion_votes ? p_phase then
   if m.discussion_votes->>p_phase=p_value then return jsonb_build_object('ok',true); end if;
   return jsonb_build_object('error','Response already recorded');
  end if;
  update public.cw4_members set discussion_votes=discussion_votes||jsonb_build_object(p_phase,p_value) where id=m.id;
  return jsonb_build_object('ok',true);
 end if;
 if p_action='note' and p_phase in ('campus','reflection') then
  if not coalesce((s.discussion_released->>p_phase)::boolean,false) then return jsonb_build_object('error','Discussion not open'); end if;
  if m.seat_no <> (select min(seat_no) from public.cw4_members where session_id=s.id and table_no=m.table_no) then return jsonb_build_object('error','Table recorder only'); end if;
  if p_value is null or length(trim(p_value)) not between 1 and 240 then return jsonb_build_object('error','Enter a takeaway (1–240 characters)'); end if;
  update public.cw4_teams set discussion_notes=discussion_notes||jsonb_build_object(p_phase,trim(p_value)) where session_id=s.id and table_no=m.table_no;
  return jsonb_build_object('ok',true);
 end if;
 return jsonb_build_object('error','Invalid capture action');
end $$;
revoke all on function public.cw4_capture493(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.cw4_capture493(text,text,text,text,text) to service_role;
