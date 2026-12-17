import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {f34Evaluate as backendEval} from './backend/care-well-lobby/engine-391.ts';
const root=path.dirname(new URL(import.meta.url).pathname);
const db={cw4_sessions:[],cw4_members:[],cw4_teams:[]};let handler;let requests=0;
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'http://mockdb.local':'synthetic-only'},serve:f=>handler=f};
const realFetch=globalThis.fetch;globalThis.fetch=async(input,opt={})=>{
 const u=new URL(input);if(u.hostname!=='mockdb.local')return realFetch(input,opt);
 const name=u.pathname.split('/').slice(3).join('/'),method=opt.method||'GET',body=opt.body?JSON.parse(opt.body):{};
 if(name==='rpc/cw4_admit_late'){
  const s=db.cw4_sessions.find(s=>s.code===body.p_code);
  if(!s||s.host_hash!==body.p_host_hash||Date.parse(s.expires_at)<=Date.now())return Response.json({error:'Invalid facilitator credential'});
  if(s.engine_version!=='3.9.2-balance'||s.phase_revision!==body.p_phase_revision||!['campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3'].includes(s.phase))return Response.json({error:'Late admission is not open at this stage'});
  if(!db.cw4_teams.some(t=>t.session_id===s.id&&t.table_no===body.p_table))return Response.json({error:'Choose an existing team'});
  for(let n=1;n<=s.seats_per_table;n++){
   if(db.cw4_members.some(m=>m.session_id===s.id&&m.table_no===body.p_table&&m.seat_no===n))continue;
   const member={id:randomUUID(),session_id:s.id,token_hash:body.p_member_hash,table_no:body.p_table,seat_no:n,late_admitted:true,acknowledged_phase:null,last_seen_at:null,last_poll_at:null};
   db.cw4_members.push(member);return Response.json({member:{id:member.id,table_no:member.table_no,seat_no:member.seat_no}});
  }
  return Response.json({error:'Table is full'});
 }
 const arr=db[name];if(!arr)throw Error(name);
 const filters=[...u.searchParams].filter(([k,v])=>v.startsWith('eq.'));const matches=r=>filters.every(([k,v])=>String(r[k])===v.slice(3));
 let result=[];
 if(method==='POST'){
  if(name==='cw4_sessions')Object.assign(body,{id:randomUUID(),code:randomBytes(6).toString('hex').toUpperCase(),phase:'lobby',phase_revision:0,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString(),closeout_note:null,completed_at:null});
  if(name==='cw4_members'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no&&x.seat_no===body.seat_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{id:randomUUID(),acknowledged_phase:null,last_seen_at:null,last_poll_at:null,late_admitted:false});}
  if(name==='cw4_teams'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{futures:[],picks:{},horizons:{},revision:0,owner_overrides:{},commitments:{},reserve_choice:null});}
  arr.push(body);result=[body];
 }else if(method==='PATCH'){result=arr.filter(matches);for(const r of result)Object.assign(r,body);}
 else result=arr.filter(matches);
 if(u.searchParams.get('order'))result=[...result].sort((a,b)=>(a.table_no-b.table_no)||(a.seat_no-b.seat_no));
 const fields=u.searchParams.get('select');if(fields)result=result.map(r=>Object.fromEntries(fields.split(',').filter(k=>k in r).map(k=>[k,r[k]])));
 return Response.json(result);
};
await import('./backend/care-well-lobby/index.ts');
async function call(action,body={},expected=200){requests++;const r=await handler(new Request('http://test.local/function',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body,engineVersion:'3.9.2-balance'})}));const data=await r.json();assert.equal(r.status,expected,action+': '+JSON.stringify(data));return data}




const created=await call('create',{tables:2,seats:5});const h={code:created.session.code,token:created.token,role:'host'};
const initial=await Promise.all(Array.from({length:3},()=>call('join',{code:h.code,table:1})));
const ps=initial.map(j=>({code:h.code,token:j.token,role:'participant'}));
await call('advance',{...h,phase:'lobby'});
const before=await call('status',h);
const req={...h,table:1,phase:before.session.phase,phaseRevision:before.session.phase_revision};
await call('admit-late',{...req,token:ps[0].token},403);
await call('admit-late',{...req,phaseRevision:req.phaseRevision-1},409);
await call('admit-late',{...req,table:2},409);
await call('join',{code:h.code,table:1},409);
const added=await Promise.all([call('admit-late',req),call('admit-late',req)]);
assert.deepEqual(added.map(j=>j.member.seat_no).sort(),[4,5]);
await call('admit-late',req,409);
const after=await call('status',h);assert.equal(after.roster.length,5);assert.equal(after.teams[0].owner,before.teams[0].owner);
assert.equal(db.cw4_members.filter(m=>m.late_admitted).length,2);
for(const j of added){
 const p={code:h.code,token:j.token,role:'participant'};
 const a=await call('status',p),b=await call('status',p);
 assert.equal(a.member.id,b.member.id);assert.equal(a.member.seat_no,j.member.seat_no);
 assert(a.roster.every(m=>m.table_no===1));
 assert.equal(a.teams[0].owner,before.teams[0].owner);
}
const final=await call('status',h);assert.equal(final.roster.length,5);
let phase=final.session.phase;
for(const next of ['arthur','baseline0','baseline1','baseline2','baseline3','select']){
 await call('advance',{...h,phase});phase=next;
 const d=await call('status',h);assert.equal(d.session.phase,next);assert(d.teams[0].owner<=3);
}
await call('commit',{...h,token:added[0].token,phase:'select',revision:0,futures:['access','connected','adapt']},403);
console.log('PASS',requests,'handler requests, two simultaneous late admissions, re-entry preserves same seat, original owners retained, wrong role/stale/full/empty table denied (mock database, not PostgreSQL)');
export {handler,db};
