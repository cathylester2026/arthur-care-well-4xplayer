import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {f34Evaluate as backendEval} from './backend/care-well-lobby/engine-391.ts';
const root=path.dirname(new URL(import.meta.url).pathname);
const db={cw4_sessions:[],cw4_members:[],cw4_teams:[]};let handler;let requests=0;
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'http://mockdb.local':'synthetic-only'},serve:f=>handler=f};
const realFetch=globalThis.fetch;globalThis.fetch=async(input,opt={})=>{
 const u=new URL(input);if(u.hostname!=='mockdb.local')return realFetch(input,opt);
 const name=u.pathname.split('/').slice(3).join('/'),method=opt.method||'GET',body=opt.body?JSON.parse(opt.body):{};
 if(name==='rpc/cw4_capture493'){
  const s=db.cw4_sessions.find(s=>s.code===body.p_code),phase=body.p_phase,action=body.p_action;
  const err=error=>Response.json({error}),ok=()=>Response.json({ok:true});
  if(!s||s.phase!==phase||s.capture_version!=='4.9.3')return err('Capture closed');
  const host=s.host_hash===body.p_hash,m=db.cw4_members.find(m=>m.session_id===s.id&&m.token_hash===body.p_hash);
  if(action==='release'&&host){s.discussion_released[phase]=true;return ok();}
  if(host||!m)return err('Participant only');
  if(action==='vote'){
   if(s.discussion_released[phase])return err('Closed');
   if(m.discussion_votes[phase]&&m.discussion_votes[phase]!==body.p_value)return err('Already recorded');
   m.discussion_votes[phase]=body.p_value;return ok();
  }
  if(action==='note'&&s.discussion_released[phase]&&m.seat_no===1){db.cw4_teams.find(t=>t.session_id===s.id&&t.table_no===m.table_no).discussion_notes[phase]=body.p_value;return ok();}
  return err('Invalid action');
 }
 if(name==='rpc/cw4_admit_late'){
  const s=db.cw4_sessions.find(s=>s.code===body.p_code);
  if(!s||s.host_hash!==body.p_host_hash||Date.parse(s.expires_at)<=Date.now())return Response.json({error:'Invalid facilitator credential'});
  if(s.engine_version!=='3.9.2-balance'||s.phase_revision!==body.p_phase_revision||!['campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3'].includes(s.phase))return Response.json({error:'Late admission is not open at this stage'});
  if(!db.cw4_teams.some(t=>t.session_id===s.id&&t.table_no===body.p_table))return Response.json({error:'Choose an existing team'});
  for(let n=1;n<=s.seats_per_table;n++){
   if(db.cw4_members.some(m=>m.session_id===s.id&&m.table_no===body.p_table&&m.seat_no===n))continue;
   const member={id:randomUUID(),session_id:s.id,token_hash:body.p_member_hash,table_no:body.p_table,seat_no:n,discussion_votes:{},late_admitted:true,acknowledged_phase:null,last_seen_at:null,last_poll_at:null};
   db.cw4_members.push(member);return Response.json({member:{id:member.id,table_no:member.table_no,seat_no:member.seat_no}});
  }
  return Response.json({error:'Table is full'});
 }
 const arr=db[name];if(!arr)throw Error(name);
 const filters=[...u.searchParams].filter(([k,v])=>v.startsWith('eq.'));const matches=r=>filters.every(([k,v])=>String(r[k])===v.slice(3));
 let result=[];
 if(method==='POST'){
  if(name==='cw4_sessions')Object.assign(body,{id:randomUUID(),code:randomBytes(6).toString('hex').toUpperCase(),phase:'lobby',phase_revision:0,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString(),closeout_note:null,completed_at:null,discussion_released:{}});
  if(name==='cw4_members'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no&&x.seat_no===body.seat_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{id:randomUUID(),acknowledged_phase:null,last_seen_at:null,last_poll_at:null,late_admitted:false,discussion_votes:{}});}
  if(name==='cw4_teams'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{futures:[],picks:{},horizons:{},revision:0,owner_overrides:{},commitments:{},reserve_choice:null,discussion_notes:{}});}
  arr.push(body);result=[body];
 }else if(method==='PATCH'){result=arr.filter(matches);for(const r of result)Object.assign(r,body);}
 else result=arr.filter(matches);
 if(u.searchParams.get('order'))result=[...result].sort((a,b)=>(a.table_no-b.table_no)||(a.seat_no-b.seat_no));
 const fields=u.searchParams.get('select');if(fields)result=result.map(r=>Object.fromEntries(fields.split(',').filter(k=>k in r).map(k=>[k,r[k]])));
 return Response.json(result);
};
await import('./backend/care-well-lobby/index.ts');
async function call(action,body={},expected=200){requests++;const r=await handler(new Request('http://test.local/function',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body,engineVersion:'3.9.2-balance'})}));const data=await r.json();assert.equal(r.status,expected,action+': '+JSON.stringify(data));return data}




export {handler,db,call};
